import { getIronSession, SessionOptions } from "iron-session";
import { cookies } from "next/headers";

export interface PanierSessionItem {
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

export interface SessionData {
  clientId?: number;
  code?: string;
  nomPrenom?: string;
  points?: number;
  totalpoints?: number;
  bonus?: number;
  niveau?: number;
  isLoggedIn: boolean;
  isAdmin?: boolean;
  isCompta?: boolean;
  panier?: PanierSessionItem[];
}

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET as string,
  cookieName: "shoto_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
  },
};

export async function getSession() {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}
