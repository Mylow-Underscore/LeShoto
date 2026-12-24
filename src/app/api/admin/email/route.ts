import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { sendCampagneEmail } from "@/lib/mailer";

const MAX_SUJET = 150;
const MAX_MESSAGE = 20000;
const MAX_TAILLE_LOT = 10;
const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type Destinataire = { email: string; nom: string };

/** Garde les adresses valides et dédupliquées (insensible à la casse). */
export function extraireDestinataires(clients: { email: string | null; nom_Prenom: string }[]): Destinataire[] {
  const vus = new Set<string>();
  const resultat: Destinataire[] = [];
  for (const client of clients) {
    const email = client.email?.trim();
    if (!email || !EMAIL_VALIDE.test(email)) continue;
    const cle = email.toLowerCase();
    if (vus.has(cle)) continue;
    vus.add(cle);
    resultat.push({ email, nom: client.nom_Prenom });
  }
  return resultat;
}

async function authorized() {
  const session = await getSession();
  if (!session.isLoggedIn || !session.isAdmin) return null;
  return session;
}

async function destinataires() {
  const clients = await prisma.fiche_Client.findMany({
    where: { email: { not: null } },
    select: { email: true, nom_Prenom: true },
  });
  return extraireDestinataires(clients);
}

export async function GET() {
  if (!await authorized()) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  try {
    return NextResponse.json(
      { total: (await destinataires()).length },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[ADMIN EMAIL] Erreur de comptage:", error);
    return NextResponse.json({ error: "Impossible de compter les destinataires." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!await authorized()) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Corps de requête JSON invalide." }, { status: 400 });
    }

    const sujet = typeof body.sujet === "string" ? body.sujet.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!sujet || sujet.length > MAX_SUJET) {
      return NextResponse.json({ error: `Sujet requis (${MAX_SUJET} caractères max).` }, { status: 400 });
    }
    if (!message || message.length > MAX_MESSAGE) {
      return NextResponse.json({ error: `Message requis (${MAX_MESSAGE} caractères max).` }, { status: 400 });
    }

    const offset = Number.isInteger(body.offset) && (body.offset as number) >= 0 ? (body.offset as number) : 0;
    const tailleLot = Number.isInteger(body.limit) && (body.limit as number) > 0
      ? Math.min(MAX_TAILLE_LOT, body.limit as number)
      : MAX_TAILLE_LOT;

    const liste = await destinataires();
    const lot = liste.slice(offset, offset + tailleLot);

    // Envoi par lots de 10 (limite Gmail ~500/jour ; évite qu'un timeout coupe l'envoi complet).
    const resultats = await Promise.allSettled(
      lot.map((destinataire) => sendCampagneEmail({
        to: destinataire.email,
        nom: destinataire.nom,
        sujet,
        message,
      })),
    );

    const envoyes = resultats.filter((resultat) => resultat.status === "fulfilled").length;
    const echoues = resultats.length - envoyes;
    if (echoues > 0) {
      const premiereErreur = resultats.find((resultat) => resultat.status === "rejected");
      console.error("[ADMIN EMAIL] Échec d'envoi:", premiereErreur?.status === "rejected" ? premiereErreur.reason : "");
    }

    const suivant = offset + lot.length;
    return NextResponse.json({
      success: true,
      sent: envoyes,
      failed: echoues,
      total: liste.length,
      nextOffset: suivant,
      done: suivant >= liste.length,
    });
  } catch (error) {
    console.error("[ADMIN EMAIL] Erreur d'envoi:", error);
    return NextResponse.json({ error: "Impossible d’envoyer le message." }, { status: 500 });
  }
}