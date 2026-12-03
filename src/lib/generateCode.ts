import { randomInt } from "node:crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 12;

export function generateClientCode(nom: string, prenom: string): string {
  const letterNom = nom.trim().charAt(0).toUpperCase() || "X";
  const letterPrenom = prenom.trim().charAt(0).toUpperCase() || "X";
  const prefix = `${letterNom}${letterPrenom}`;

  const suffix = Array.from(
    { length: CODE_LENGTH },
    () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
  ).join("");

  return `${prefix}-${suffix.slice(0, 4)}-${suffix.slice(4, 8)}-${suffix.slice(8)}`;
}
