import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 10;
const MAX_TRACKED_IPS = 5000;

type LoginAttempts = {
  count: number;
  resetAt: number;
};

const loginAttemptsByIp = new Map<string, LoginAttempts>();

function getClientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || req.headers.get("x-real-ip")?.trim()
    || "unknown";
}

function registerLoginAttempt(ip: string) {
  const now = Date.now();

  if (loginAttemptsByIp.size >= MAX_TRACKED_IPS) {
    for (const [trackedIp, attempts] of loginAttemptsByIp) {
      if (attempts.resetAt <= now) loginAttemptsByIp.delete(trackedIp);
    }

    if (loginAttemptsByIp.size >= MAX_TRACKED_IPS) {
      const oldestIp = loginAttemptsByIp.keys().next().value;
      if (oldestIp) loginAttemptsByIp.delete(oldestIp);
    }
  }

  const attempts = loginAttemptsByIp.get(ip);

  if (!attempts || attempts.resetAt <= now) {
    loginAttemptsByIp.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return { limited: false, retryAfter: 0 };
  }

  if (attempts.count >= MAX_LOGIN_ATTEMPTS) {
    return {
      limited: true,
      retryAfter: Math.max(1, Math.ceil((attempts.resetAt - now) / 1000)),
    };
  }

  attempts.count += 1;
  return { limited: false, retryAfter: 0 };
}

export async function POST(req: NextRequest) {
  try {
    const rateLimit = registerLoginAttempt(getClientIp(req));

    if (rateLimit.limited) {
      return NextResponse.json(
        { error: "Trop de tentatives. Réessaie dans quelques minutes." },
        { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
      );
    }

    const body = await req.json();
    const code = body?.code;

    if (!code || typeof code !== "string" || code.trim() === "") {
      return NextResponse.json({ error: "Code manquant" }, { status: 400 });
    }

    const normalizedCode = code.trim().toUpperCase();

    let client;
    try {
      client = await prisma.fiche_Client.findUnique({
        where: { code_Reference: normalizedCode },
      });
    } catch (dbError) {
      console.error("DB error:", dbError);
      return NextResponse.json(
        { error: "Impossible de contacter la base de données. Réessaie dans un instant." },
        { status: 503 }
      );
    }

    if (!client) {
      return NextResponse.json(
        { error: "Code client invalide. Contacte-nous si tu penses que c'est une erreur." },
        { status: 401 }
      );
    }

    const session = await getSession();
    if (session.code !== client.code_Reference) {
      session.panier = [];
    }
    session.clientId = client.id;
    session.code = client.code_Reference;
    session.nomPrenom = client.nom_Prenom;
    session.points = client.points_Fidelite;
    session.totalpoints = client.pointsTotal;
    session.bonus = client.bonus_Acquis;
    session.niveau = client.level;
    session.isLoggedIn = true;
    session.isCompta = client.code_Reference === process.env.COMPTA_CODE || client.code_Reference === process.env.ADMIN_CODE;
    session.isAdmin = client.code_Reference === process.env.ADMIN_CODE;
    await session.save();

    return NextResponse.json({
      success: true,
      client: {
        id: client.id,
        code: client.code_Reference,
        nomPrenom: client.nom_Prenom,
        points: client.points_Fidelite,
        totalpoints: client.pointsTotal,
        bonus: client.bonus_Acquis,
        niveau: client.level,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Erreur serveur inattendue." }, { status: 500 });
  }
}
