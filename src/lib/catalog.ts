import { siteAssetUrl } from "@/lib/imageLoader";

export const PRODUCT_CATEGORIES = ["Mangas", "Coques", "Goodies", "Figurines"] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export type Product = {
  id: string;
  name: string;
  category: ProductCategory;
  priceCents: number;
  description: string;
  image: string;
  imageAlt: string;
  customizable?: boolean;
};

export const PRODUCTS: readonly Product[] = [
  { id: "manga", name: "Manga", category: "Mangas", priceCents: 790, description: "Un manga à choisir parmi les rayons de la bibliothèque du Shoto.", image: siteAssetUrl("/boutique/optimized/WA0007-1600.webp"), imageAlt: "Étagères remplies de mangas dans la bibliothèque du Shoto" },
  { id: "coque-custom", name: "Coque personnalisée", category: "Coques", priceCents: 2490, description: "Ton image, ton personnage ou ton idée sur une coque unique.", image: siteAssetUrl("/boutique/optimized/WA0029-1600.webp"), imageAlt: "Sélection d’objets et de visuels personnalisables dans la boutique", customizable: true },
  { id: "porte-cle-shoto", name: "Porte-clès", category: "Goodies", priceCents: 690, description: "Le petit compagnon à accrocher partout.", image: siteAssetUrl("/boutique/optimized/WA0058-1600.webp"), imageAlt: "Peluche et petits accessoires manga sur un présentoir" },
  { id: "tote-bag", name: "Tote bag manga", category: "Goodies", priceCents: 1490, description: "Pour tes mangas, tes courses et tes trouvailles.", image: siteAssetUrl("/boutique/optimized/WA0003-1600.webp"), imageAlt: "Tote bags manga accrochés près du comptoir du Shoto" },
  { id: "sticker-pack", name: "Pack de stickers", category: "Goodies", priceCents: 490, description: "Une sélection de stickers pour customiser ton univers.", image: siteAssetUrl("/boutique/optimized/WA0055-1600.webp"), imageAlt: "Badges et petites illustrations à collectionner sur un présentoir" },
  { id: "figurine-collector", name: "Figurine collector", category: "Figurines", priceCents: 2990, description: "Pièces en quantité limitée selon les arrivages.", image: siteAssetUrl("/boutique/optimized/WA0042-1600.webp"), imageAlt: "Gros plan sur des figurines collector dans une vitrine" },
];

export function getProductById(id: unknown): Product | undefined {
  if (typeof id !== "string") return undefined;
  return PRODUCTS.find((product) => product.id === id);
}

export function formatPrice(priceCents: number): string {
  return `${(priceCents / 100).toFixed(2).replace(".", ",")}€`;
}
