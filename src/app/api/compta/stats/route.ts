import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getCurrentMonthRange, loyaltyPointsToEuroCents } from "@/lib/stats";

export async function GET() {
  try {
    const session = await getSession();
    if (!session.isLoggedIn) {
      return NextResponse.json({ error: "Non connecté." }, { status: 401 });
    }
    if (!session.isCompta && !session.isAdmin) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    const { start, end } = getCurrentMonthRange();
    const monthly = await prisma.logs_Points_Fidelite.aggregate({
      where: {
        createdAt: {
          gte: start,
          lt: end,
        },
      },
      _sum: { pointsUtilises: true },
      _count: { _all: true },
    });

    const pointsDepenses = monthly._sum.pointsUtilises ?? 0;

    return NextResponse.json(
      {
        periode: { debut: start, finExclusive: end },
        pointsDepenses,
        equivalentCentimes: loyaltyPointsToEuroCents(pointsDepenses),
        operations: monthly._count._all,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[COMPTA STATS] Erreur :", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
