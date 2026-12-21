import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { normalizeTitle } from "@/lib/coverSearch";

const MAX_PAGE_SIZE = 120;
const MAX_QUANTITY = 1_000_000;
const MAX_PRICE_CENTS = 1_000_000_00;

type StockItemDTO = {
  id: number;
  productId: string;
  type: "manga" | "coque";
  name: string;
  details: string;
  quantity: number;
  reserved: number;
  available: number;
  priceCents: number;
};

function dto(type: "manga" | "coque", stockId: number, productId: string, name: string, details: string, stock: { quantity: number; reserved: number; priceCents: number }): StockItemDTO {
  return {
    id: stockId,
    productId,
    type,
    name,
    details,
    quantity: stock.quantity,
    reserved: stock.reserved,
    available: Math.max(0, stock.quantity - stock.reserved),
    priceCents: stock.priceCents,
  };
}

async function authorized() {
  const session = await getSession();
  if (!session.isLoggedIn || !session.isAdmin) return null;
  return session;
}

function parsePositiveInteger(value: unknown, fallback?: number): number | null {
  if (typeof value !== "number" && typeof value !== "string") return fallback ?? null;
  const normalized = String(value).trim();
  if (!/^\d+$/.test(normalized)) return fallback ?? null;
  const amount = Number(normalized);
  return Number.isSafeInteger(amount) ? amount : fallback ?? null;
}

function parseText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= maxLength ? trimmed : null;
}

export async function GET(request: NextRequest) {
  if (!await authorized()) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  const params = request.nextUrl.searchParams;
  const category = params.get("category");
  const type = category === "coque" || category === "coques" ? "coque" : category === "manga" || category === "mangas" ? "manga" : null;
  const query = normalizeTitle((params.get("q") ?? "").trim().slice(0, 120));
  const lowOnly = params.get("low") === "1";
  const offset = parsePositiveInteger(params.get("offset"), 0) ?? 0;
  const limit = Math.min(MAX_PAGE_SIZE, parsePositiveInteger(params.get("limit"), 60) ?? 60);

  try {
    const mangas = type === "coque" ? [] : await prisma.manga.findMany({
      include: { stock: true },
      orderBy: [{ title: "asc" }, { tome: "asc" }],
    });
    const coques = type === "manga" ? [] : await prisma.coque.findMany({
      include: { stock: true },
      orderBy: [{ brand: "asc" }, { model: "asc" }],
    });

    let items: StockItemDTO[] = [
      ...mangas.map((manga) => dto(
        "manga",
        manga.stockId,
        `manga:${manga.publisher}:${manga.title}:${manga.tome}`,
        `${manga.title} · Tome ${manga.tome}`,
        manga.publisher,
        manga.stock,
      )),
      ...coques.map((coque) => dto(
        "coque",
        coque.stockId,
        `coque:${coque.brand}:${coque.model}`,
        `${coque.brand} · ${coque.model}`,
        "Coque",
        coque.stock,
      )),
    ].filter((item) => !query || normalizeTitle(`${item.name} ${item.details} ${item.productId}`).includes(query));

    if (lowOnly) {
      items = items
        .filter((item) => item.available <= 1)
        .sort((a, b) => a.available - b.available || a.name.localeCompare(b.name, "fr"));
    }

    return NextResponse.json(
      { items: items.slice(offset, offset + limit), total: items.length, offset, limit },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[ADMIN STOCK] Erreur de chargement:", error);
    return NextResponse.json({ error: "Impossible de charger le stock." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!await authorized()) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const type = body.type;
    const quantity = parsePositiveInteger(body.quantity);
    const priceCents = parsePositiveInteger(body.priceCents);

    if (quantity === null || quantity > MAX_QUANTITY || priceCents === null || priceCents > MAX_PRICE_CENTS) {
      return NextResponse.json({ error: "Quantité ou prix invalide." }, { status: 400 });
    }

    if (type === "manga") {
      const title = parseText(body.title, 191);
      const publisher = parseText(body.publisher, 191);
      const tome = parsePositiveInteger(body.tome);

      if (!title || !publisher || tome === null || tome < 1) {
        return NextResponse.json({ error: "Titre, éditeur et tome requis." }, { status: 400 });
      }

      const productId = `manga:${publisher}:${title}:${tome}`;
      const item = await prisma.$transaction(async (tx) => {
        const stock = await tx.stock.create({
          data: { productId, quantity, reserved: 0, priceCents },
        });
        return tx.manga.create({
          data: {
            stockId: stock.id,
            title,
            publisher,
            tome,
          },
          include: { stock: true },
        });
      });

      return NextResponse.json({
        success: true,
        item: dto("manga", item.stockId, productId, `${item.title} · Tome ${item.tome}`, item.publisher, item.stock),
      }, { status: 201 });
    }

    if (type === "coque") {
      const brand = parseText(body.brand, 191);
      const model = parseText(body.model, 191);

      if (!brand || !model) {
        return NextResponse.json({ error: "Marque et modèle requis." }, { status: 400 });
      }

      const productId = `coque:${brand}:${model}`;
      const item = await prisma.$transaction(async (tx) => {
        const stock = await tx.stock.create({
          data: { productId, quantity, reserved: 0, priceCents },
        });
        return tx.coque.create({
          data: {
            stockId: stock.id,
            brand,
            model,
          },
          include: { stock: true },
        });
      });

      return NextResponse.json({
        success: true,
        item: dto("coque", item.stockId, productId, `${item.brand} · ${item.model}`, "Coque", item.stock),
      }, { status: 201 });
    }

    return NextResponse.json({ error: "Catégorie d’article inconnue." }, { status: 400 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "Cet article existe déjà dans le stock." }, { status: 409 });
    }
    console.error("[ADMIN STOCK] Erreur de création:", error);
    return NextResponse.json({ error: "Impossible d’ajouter cet article." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!await authorized()) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const id = parsePositiveInteger(body.id);
    const quantity = parsePositiveInteger(body.quantity);
    const priceCents = parsePositiveInteger(body.priceCents);

    if (id === null || quantity === null || quantity > MAX_QUANTITY || priceCents === null || priceCents > MAX_PRICE_CENTS) {
      return NextResponse.json({ error: "Identifiant, quantité ou prix invalide." }, { status: 400 });
    }

    const current = await prisma.stock.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Article introuvable." }, { status: 404 });
    if (quantity < current.reserved) {
      return NextResponse.json({ error: "La quantité ne peut pas être inférieure aux articles réservés." }, { status: 409 });
    }

    await prisma.stock.update({
      where: { id },
      data: { quantity, priceCents },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ADMIN STOCK] Erreur de modification:", error);
    return NextResponse.json({ error: "Impossible de modifier cet article." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!await authorized()) {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const id = parsePositiveInteger(body.id);
    if (id === null) return NextResponse.json({ error: "Identifiant invalide." }, { status: 400 });

    const deleted = await prisma.stock.deleteMany({ where: { id } });
    if (deleted.count === 0) return NextResponse.json({ error: "Article introuvable." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ADMIN STOCK] Erreur de suppression:", error);
    return NextResponse.json({ error: "Impossible de supprimer cet article." }, { status: 500 });
  }
}