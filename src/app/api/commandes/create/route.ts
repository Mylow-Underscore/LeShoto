import { after, NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession, type PanierSessionItem } from "@/lib/session";
import { sendCommandeConfirmation, sendCommandeNotifAdmin } from "@/lib/mailer";
import { formatPrice } from "@/lib/catalog";
import { resolveBoutiqueProduct } from "@/lib/boutiqueCatalog";
import type { BoutiqueCatalogItem } from "@/types/boutique";
import { createOnlineOrderKey, isUniqueConstraintError } from "@/lib/orders";

const MAX_ITEM_QUANTITY = 50;
const MAX_ORDER_NOTE_LENGTH = 10000;

type OrderWithLines = Prisma.CommandeEnLigneGetPayload<{ include: { lignes: true } }>;
type OrderResult = { commande: OrderWithLines; created: boolean };

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.code || !session.clientId) {
      return NextResponse.json({ error: "Connecte-toi pour commander." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Corps de requête JSON invalide." }, { status: 400 });
    }

    const noteGlobale = typeof body.noteGlobale === "string" && body.noteGlobale.trim()
      ? body.noteGlobale.trim()
      : null;
    if (noteGlobale && noteGlobale.length > MAX_ORDER_NOTE_LENGTH) {
      return NextResponse.json(
        { error: `La note est limitée à ${MAX_ORDER_NOTE_LENGTH} caractères.` },
        { status: 400 },
      );
    }

    // Adresse de livraison optionnelle (renseignée si le client veut se faire livrer).
    const adresseLivraison = typeof body.adresseLivraison === "string"
      ? body.adresseLivraison.trim().slice(0, 500)
      : "";

    const client = await prisma.fiche_Client.findUnique({
      where: { id: session.clientId },
    });
    if (!client) return NextResponse.json({ error: "Client introuvable." }, { status: 404 });

    const panierItems = session.panier ?? [];
    if (panierItems.length === 0) {
      return NextResponse.json({ error: "Ton panier est vide." }, { status: 400 });
    }

    const itemsWithProducts: { item: PanierSessionItem; product: BoutiqueCatalogItem }[] = [];

    for (const item of panierItems) {
      if (!Number.isInteger(item.quantite) || item.quantite < 1 || item.quantite > MAX_ITEM_QUANTITY) {
        return NextResponse.json(
          { error: "Ton panier contient un article ou une quantité invalide. Actualise-le avant de commander." },
          { status: 400 },
        );
      }

      const product = await resolveBoutiqueProduct(item.productId);
      if (!product || !product.available || item.quantite > product.quantity || product.priceCents < 1) {
        return NextResponse.json(
          { error: "Un article de ton panier n’est plus disponible ou son prix n’est pas défini. Actualise-le avant de commander." },
          { status: 409 },
        );
      }

      itemsWithProducts.push({ item, product });
    }

    const totalCents = itemsWithProducts.reduce(
      (total, { item, product }) => total + product.priceCents * item.quantite,
      0,
    );
    const totalStr = formatPrice(totalCents);
    const idempotencyKey = createOnlineOrderKey(client.id, panierItems, noteGlobale);

    let orderResult: OrderResult;

    try {
      orderResult = await prisma.$transaction(async (tx): Promise<OrderResult> => {
        const existing = await tx.commandeEnLigne.findUnique({
          where: { idempotencyKey },
          include: { lignes: true },
        });
        if (existing) return { commande: existing, created: false };

        const commande = await tx.commandeEnLigne.create({
          data: {
            clientCode: client.code_Reference,
            clientNom: client.nom_Prenom,
            clientEmail: client.email ?? null,
            clientTel: client.tel ?? null,
            total: totalCents,
            statut: "en_attente",
            noteGlobale,
            idempotencyKey,
            lienPaiement: process.env.LIEN_PAIEMENT ?? "https://paiement.example.fr/leshoto",
            lignes: {
              create: itemsWithProducts.map(({ item, product }) => ({
                categorie: product.category,
                produit: product.name,
                modele: item.modele,
                quantite: item.quantite,
                prix: product.priceCents,
                personnalise: Boolean(product.customizable),
                noteClient: item.noteClient,
                productId: item.productId ?? null,
              })),
            },
          },
          include: { lignes: true },
        });

        return { commande, created: true };
      });
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;

      const existing = await prisma.commandeEnLigne.findUnique({
        where: { idempotencyKey },
        include: { lignes: true },
      });
      if (!existing) throw error;
      orderResult = { commande: existing, created: false };
    }

    const { commande, created } = orderResult;
    session.panier = [];
    await session.save();

    if (created) {
      after(async () => {
        const deliveries: Promise<unknown>[] = [];

        if (client.email) {
          deliveries.push(sendCommandeConfirmation({
            clientEmail: client.email,
            clientNom: client.nom_Prenom,
            clientCode: client.code_Reference,
            lignes: commande.lignes,
            total: totalStr,
            noteGlobale: noteGlobale ?? undefined,
            commandeId: commande.id,
            lienPaiement: commande.lienPaiement ?? "",
          }));
        }

        deliveries.push(sendCommandeNotifAdmin({
          clientNom: client.nom_Prenom,
          clientCode: client.code_Reference,
          clientEmail: client.email ?? undefined,
          clientTel: client.tel ?? undefined,
          lignes: commande.lignes,
          total: totalStr,
          noteGlobale: noteGlobale ?? undefined,
          commandeId: commande.id,
          adresseLivraison: adresseLivraison || undefined,
        }));

        const results = await Promise.allSettled(deliveries);
        results.forEach((result) => {
          if (result.status === "rejected") {
            console.error(`Commande #${commande.id}: échec d'envoi d'un e-mail`, result.reason);
          }
        });
      });
    }

    return NextResponse.json({
      success: true,
      commandeId: commande.id,
      total: commande.total,
      totalFormate: formatPrice(commande.total),
      duplicate: !created,
    });
  } catch (error) {
    console.error("Commande error:", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
