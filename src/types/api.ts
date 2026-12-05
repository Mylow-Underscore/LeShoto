export const ORDER_STATUSES = [
  "en_attente",
  "confirmee",
  "en_preparation",
  "prete",
  "recuperee",
  "annulee",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && ORDER_STATUSES.includes(value as OrderStatus);
}

export const ORDER_CHANNELS = ["en_ligne", "sur_place"] as const;
export type OrderChannel = (typeof ORDER_CHANNELS)[number];

export function isOrderChannel(value: unknown): value is OrderChannel {
  return typeof value === "string" && ORDER_CHANNELS.includes(value as OrderChannel);
}

export interface ClientDTO {
  id: number;
  code: string;
  nomPrenom: string;
  points: number;
  pointsTotal: number;
  bonus: number;
  tel: string | null;
  email: string | null;
  achats: number;
  createdAt: string;
  level?: number;
  niveau?: number;
}

export interface CommandeLigneDTO {
  id?: number;
  commandeId?: number;
  categorie: string;
  produit: string;
  modele: string | null;
  quantite: number;
  prix: number;
  personnalise?: boolean;
  noteClient: string | null;
}

export interface CommandeDTO {
  id: number;
  clientCode: string;
  clientNom: string;
  clientEmail: string | null;
  clientTel: string | null;
  total: number;
  statut: OrderStatus;
  canal: OrderChannel;
  lienPaiement?: string | null;
  noteGlobale: string | null;
  createdAt: string;
  updatedAt?: string;
  lignes: CommandeLigneDTO[];
}

export interface PanierItemDTO {
  id: string;
  productId?: string;
  categorie: string;
  produit: string;
  modele: string | null;
  quantite: number;
  prix: string;
  personnalise: boolean;
  noteClient: string | null;
}
