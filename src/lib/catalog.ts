export const PRODUCT_CATEGORIES = ["Coques", "Goodies", "Figurines"] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export type Product = {
  id: string;
  name: string;
  category: ProductCategory;
  priceCents: number;
  description: string;
  emoji: string;
  customizable?: boolean;
};

export const PRODUCTS: readonly Product[] = [
  { id: "coque-shoto", name: "Coque Le Shoto", category: "Coques", priceCents: 1990, description: "Coque protectrice exclusive, finition mate.", emoji: "📱", customizable: true },
  { id: "coque-anime", name: "Coque anime", category: "Coques", priceCents: 1990, description: "Choisis ton univers préféré parmi nos visuels du moment.", emoji: "⚡", customizable: true },
  { id: "coque-custom", name: "Coque personnalisée", category: "Coques", priceCents: 2490, description: "Ton image, ton personnage ou ton idée sur une coque unique.", emoji: "🎨", customizable: true },
  { id: "porte-cle-shoto", name: "Porte-clés Le Shoto", category: "Goodies", priceCents: 690, description: "Le petit compagnon à accrocher partout.", emoji: "🔑" },
  { id: "tote-bag", name: "Tote bag manga", category: "Goodies", priceCents: 1490, description: "Pour tes mangas, tes courses et tes trouvailles.", emoji: "🛍️" },
  { id: "sticker-pack", name: "Pack de stickers", category: "Goodies", priceCents: 490, description: "Une sélection de stickers pour customiser ton univers.", emoji: "✨" },
  { id: "figurine-mystere", name: "Figurine mystère", category: "Figurines", priceCents: 1290, description: "Une figurine surprise à découvrir en boutique.", emoji: "🗿" },
  { id: "figurine-collector", name: "Figurine collector", category: "Figurines", priceCents: 2990, description: "Pièces en quantité limitée selon les arrivages.", emoji: "🏆" },
];

export function getProductById(id: unknown): Product | undefined {
  if (typeof id !== "string") return undefined;
  return PRODUCTS.find((product) => product.id === id);
}

export function formatPrice(priceCents: number): string {
  return `${(priceCents / 100).toFixed(2).replace(".", ",")}€`;
}
