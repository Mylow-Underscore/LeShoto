export type ProductVariant = {
  id: string;
  label: string;
  available: boolean;
  quantity: number;
};

export type ProductVariantMap = Record<string, ProductVariant[]>;

export type BoutiqueCategory = "Mangas" | "Coques" | "Goodies" | "Figurines";

export type BoutiqueCatalogItem = {
  id: string;
  category: BoutiqueCategory;
  name: string;
  /** Titre de la série sans le tome ; utilisé par la carte boutique des mangas. */
  seriesTitle?: string;
  description: string;
  priceCents: number;
  image: string;
  imageAlt: string;
  available: boolean;
  quantity: number;
  customizable?: boolean;
};

export type BoutiqueCatalogResponse = {
  items: BoutiqueCatalogItem[];
  total: number;
  offset: number;
  limit: number;
};
