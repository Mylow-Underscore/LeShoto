import { NextRequest, NextResponse } from "next/server";
import { getSession, PanierSessionItem } from "@/lib/session";
import { formatPrice } from "@/lib/catalog";
import { resolveBoutiqueProduct } from "@/lib/boutiqueCatalog";

// The encrypted session itself is a browser cookie: keep the payload well below
// the usual 4 KB cookie limit.
const MAX_CART_ITEMS = 10;
const MAX_ITEM_QUANTITY = 20;

function getPanier(session: { panier?: PanierSessionItem[] }) {
  return Array.isArray(session.panier) ? session.panier : [];
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.code) {
      return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    }
    return NextResponse.json({ items: getPanier(session) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.code) {
      return NextResponse.json({ error: "Connecte-toi pour ajouter au panier." }, { status: 401 });
    }
    const body = await req.json();
    const { productId, quantite, noteClient } = body;
    const normalizedQuantity = quantite === undefined ? 1 : quantite;

    if (!Number.isInteger(normalizedQuantity) || normalizedQuantity < 1 || normalizedQuantity > MAX_ITEM_QUANTITY) {
      return NextResponse.json({ error: `La quantité doit être comprise entre 1 et ${MAX_ITEM_QUANTITY}.` }, { status: 400 });
    }
    const product = await resolveBoutiqueProduct(productId);
    if (!product) {
      return NextResponse.json({ error: "Produit invalide." }, { status: 400 });
    }
    if (product.priceCents < 1) {
      return NextResponse.json({ error: "Le prix de cet article n’est pas encore défini." }, { status: 409 });
    }
    if (!product.available || normalizedQuantity > product.quantity) {
      return NextResponse.json({ error: "Cet article n’est plus disponible en quantité suffisante." }, { status: 409 });
    }
    const items = getPanier(session);
    if (items.length >= MAX_CART_ITEMS) {
      return NextResponse.json({ error: "Le panier est limité à 10 articles." }, { status: 400 });
    }
    const item: PanierSessionItem = {
      id: crypto.randomUUID(),
      productId: product.id,
      categorie: product.category,
      produit: product.name,
      modele: null,
      quantite: normalizedQuantity,
      prix: formatPrice(product.priceCents),
      personnalise: Boolean(product.customizable),
      noteClient: typeof noteClient === "string" ? noteClient.trim() || null : null,
    };
    session.panier = [...items, item];
    await session.save();
    const count = session.panier.length;
    return NextResponse.json({ success: true, item, count });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.code) {
      return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    }
    const { id, quantite } = await req.json();
    if (typeof id !== "string" || !Number.isInteger(quantite) || quantite < 1 || quantite > MAX_ITEM_QUANTITY) {
      return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
    }
    const items = getPanier(session);
    const itemIndex = items.findIndex((item) => item.id === id);
    if (itemIndex === -1) {
      return NextResponse.json({ error: "Item introuvable." }, { status: 404 });
    }
    const updated = { ...items[itemIndex], quantite };
    session.panier = items.map((item, index) => index === itemIndex ? updated : item);
    await session.save();
    return NextResponse.json({ success: true, item: updated });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.code) {
      return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    }
    const { id } = await req.json();
    if (typeof id !== "string") {
      return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
    }
    const items = getPanier(session);
    if (!items.some((item) => item.id === id)) {
      return NextResponse.json({ error: "Item introuvable." }, { status: 404 });
    }
    session.panier = items.filter((item) => item.id !== id);
    await session.save();
    const count = session.panier.length;
    return NextResponse.json({ success: true, count });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
