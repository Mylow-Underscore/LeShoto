import { prisma } from "@/lib/prisma";
import { PRODUCTS, type Product } from "@/lib/catalog";
import { normalizeTitle } from "@/lib/coverSearch";
import { siteAssetUrl } from "@/lib/imageLoader";
import type { BoutiqueCatalogItem, BoutiqueCategory } from "@/types/boutique";

const MANGA_FALLBACK_IMAGE = siteAssetUrl("/boutique/optimized/WA0007-1600.webp");
const COQUE_FALLBACK_IMAGE = siteAssetUrl("/boutique/optimized/WA0029-1600.webp");
const MAX_PAGE_SIZE = 120;

export type MangaCatalogRecord = {
  title: string;
  tome: number;
  publisher: string;
  coverKey: string | null;
  stock: { quantity: number; reserved: number; priceCents: number };
};

export type CoqueCatalogRecord = {
  brand: string;
  model: string;
  stock: { quantity: number; reserved: number; priceCents: number };
};

export type VariantProductId =
  | { kind: "manga"; publisher: string; title: string; tome: number }
  | { kind: "coque"; brand: string; model: string };

export function buildCatalogCoverUrl(coverKey: string | null): string {
  return coverKey
    ? `/api/boutique/cover?key=${encodeURIComponent(coverKey)}`
    : "";
}

export function parseVariantProductId(productId: string): VariantProductId | null {
  const parts = productId.split(":");
  const kind = parts[0];

  if (kind === "manga" && parts.length >= 4) {
    const tome = Number(parts.at(-1));
    if (!Number.isInteger(tome) || tome < 1) return null;
    return {
      kind: "manga",
      publisher: parts[1],
      title: parts.slice(2, -1).join(":"),
      tome,
    };
  }

  if (kind === "coque" && parts.length === 3 && parts[1] && parts[2]) {
    return { kind: "coque", brand: parts[1], model: parts[2] };
  }

  return null;
}

export function mangaCatalogItem(manga: MangaCatalogRecord): BoutiqueCatalogItem {
  const available = Math.max(0, manga.stock.quantity - manga.stock.reserved);
  const coverUrl = buildCatalogCoverUrl(manga.coverKey);

  return {
    id: `manga:${manga.publisher}:${manga.title}:${manga.tome}`,
    category: "Mangas",
    name: `${manga.title} · Tome ${manga.tome}`,
    seriesTitle: manga.title,
    description: `${manga.publisher} · ${available > 0 ? `${available} exemplaire${available > 1 ? "s" : ""} disponible${available > 1 ? "s" : ""}` : "Rupture de stock"}`,
    priceCents: manga.stock.priceCents,
    image: coverUrl || MANGA_FALLBACK_IMAGE,
    imageAlt: `Couverture de ${manga.title}, tome ${manga.tome}`,
    available: available > 0,
    quantity: available,
  };
}

export function coqueCatalogItem(coque: CoqueCatalogRecord): BoutiqueCatalogItem {
  const available = Math.max(0, coque.stock.quantity - coque.stock.reserved);

  return {
    id: `coque:${coque.brand}:${coque.model}`,
    category: "Coques",
    name: `${coque.brand} · ${coque.model}`,
    description: available > 0 ? `${available} coque${available > 1 ? "s" : ""} disponible${available > 1 ? "s" : ""}` : "Rupture de stock",
    priceCents: coque.stock.priceCents,
    image: COQUE_FALLBACK_IMAGE,
    imageAlt: `Coque ${coque.brand} pour ${coque.model}`,
    available: available > 0,
    quantity: available,
  };
}

export function staticCatalogItem(product: Product): BoutiqueCatalogItem {
  return {
    id: product.id,
    category: product.category,
    name: product.name,
    description: product.description,
    priceCents: product.priceCents,
    image: product.image,
    imageAlt: product.imageAlt,
    available: true,
    quantity: Number.MAX_SAFE_INTEGER,
    customizable: product.customizable,
  };
}

export function groupMangasByFirstVolume<T extends MangaCatalogRecord>(mangas: readonly T[]): T[] {
  const firstVolumes = new Map<string, T>();

  for (const manga of mangas) {
    const key = `${normalizeTitle(manga.publisher)}\u0000${normalizeTitle(manga.title)}`;
    const current = firstVolumes.get(key);
    if (!current || manga.tome < current.tome) firstVolumes.set(key, manga);
  }

  return [...firstVolumes.values()];
}

export function matchesCatalogQuery(item: BoutiqueCatalogItem, query: string): boolean {
  const normalizedQuery = normalizeTitle(query);
  if (!normalizedQuery) return true;
  return normalizeTitle(`${item.name} ${item.description}`).includes(normalizedQuery);
}

export async function getBoutiqueCatalog({
  category,
  query = "",
  offset = 0,
  limit = MAX_PAGE_SIZE,
}: {
  category: BoutiqueCategory;
  query?: string;
  offset?: number;
  limit?: number;
}): Promise<{ items: BoutiqueCatalogItem[]; total: number }> {
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, limit));
  const start = Math.max(0, offset);

  if (category === "Mangas") {
    const mangas = await prisma.manga.findMany({
      include: { stock: true },
      orderBy: [{ title: "asc" }, { tome: "asc" }],
    });
    const firstVolumes = groupMangasByFirstVolume(mangas);
    const items = firstVolumes
      .map(mangaCatalogItem)
      .filter((item) => matchesCatalogQuery(item, query));
    return { items: items.slice(start, start + pageSize), total: items.length };
  }

  if (category === "Coques") {
    const coques = await prisma.coque.findMany({
      include: { stock: true },
      orderBy: [{ brand: "asc" }, { model: "asc" }],
    });
    const items = coques
      .map(coqueCatalogItem)
      .filter((item) => matchesCatalogQuery(item, query));
    return { items: items.slice(start, start + pageSize), total: items.length };
  }

  const items = PRODUCTS
    .filter((product) => product.category === category)
    .map(staticCatalogItem)
    .filter((item) => matchesCatalogQuery(item, query));
  return { items: items.slice(start, start + pageSize), total: items.length };
}

/** Tous les tomes d'une série manga (même éditeur + titre), triés par tome. */
export async function getMangaVolumes(productId: string): Promise<BoutiqueCatalogItem[]> {
  const variant = parseVariantProductId(productId);
  if (!variant || variant.kind !== "manga") return [];

  const mangas = await prisma.manga.findMany({
    where: { publisher: variant.publisher, title: variant.title },
    include: { stock: true },
    orderBy: { tome: "asc" },
  });
  return mangas.map(mangaCatalogItem);
}

export async function resolveBoutiqueProduct(productId: unknown): Promise<BoutiqueCatalogItem | null> {
  if (typeof productId !== "string") return null;

  const staticProduct = PRODUCTS.find((product) => product.id === productId);
  if (staticProduct) return staticCatalogItem(staticProduct);

  const variant = parseVariantProductId(productId);
  if (!variant) return null;

  if (variant.kind === "manga") {
    const manga = await prisma.manga.findUnique({
      where: {
        publisher_title_tome: {
          publisher: variant.publisher,
          title: variant.title,
          tome: variant.tome,
        },
      },
      include: { stock: true },
    });
    return manga ? mangaCatalogItem(manga) : null;
  }

  const coque = await prisma.coque.findUnique({
    where: {
      brand_model: {
        brand: variant.brand,
        model: variant.model,
      },
    },
    include: { stock: true },
  });
  return coque ? coqueCatalogItem(coque) : null;
}