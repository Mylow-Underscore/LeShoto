import nodemailer from "nodemailer";
import { formatPrice } from "@/lib/catalog";

export const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

interface Ligne {
  produit: string;
  modele: string | null;
  categorie: string;
  quantite: number;
  prix: number;
  noteClient: string | null;
}

function lignesHtml(lignes: Ligne[]): string {
  return lignes.map((l) => `
    <tr>
      <td style="color:#fff;font-size:14px;font-weight:600;padding:10px 0;border-bottom:1px solid #222;">${escapeHtml(l.produit)}${l.modele ? ` <span style="color:#BFBFBF;font-size:12px;">(${escapeHtml(l.modele)})</span>` : ""}</td>
      <td style="color:#BFBFBF;font-size:13px;text-align:center;padding:10px 0;border-bottom:1px solid #222;">×${l.quantite}</td>
      <td style="color:#FF66C4;font-size:14px;font-weight:700;text-align:right;padding:10px 0;border-bottom:1px solid #222;">${formatPrice(l.prix)}</td>
    </tr>
    ${l.noteClient ? `<tr><td colspan="3" style="color:#8B88A8;font-size:12px;font-style:italic;padding:4px 0 10px;border-bottom:1px solid #222;">↳ ${escapeHtml(l.noteClient)}</td></tr>` : ""}
  `).join("");
}

/** Convertit un message texte brut en HTML sûr (échappement + sauts de ligne). */
export function messageEnHtml(message: string): string {
  return escapeHtml(message).replace(/\r\n/g, "\n").replace(/\n/g, "<br>");
}

/** Email de campagne envoyé aux clients (template même identité que les confirmations). */
export async function sendCampagneEmail({ to, nom, sujet, message }: {
  to: string; nom: string; sujet: string; message: string;
}) {
  const html = `
<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#000;font-family:'Helvetica Neue',Arial,sans-serif;">
<div style="max-width:600px;margin:0 auto;background:#111;border:1px solid #222;">
  <div style="background:linear-gradient(135deg,#80004E,#FF66C4);padding:36px;">
    <p style="color:rgba(255,255,255,0.7);font-size:11px;letter-spacing:0.4em;text-transform:uppercase;margin:0 0 6px;">⛩️ Le Shoto Manga Café</p>
    <h1 style="color:#fff;font-size:24px;font-weight:900;margin:0;">${escapeHtml(sujet)}</h1>
  </div>
  <div style="padding:32px;">
    <p style="color:#BFBFBF;font-size:15px;line-height:1.7;margin:0 0 20px;">Bonjour <strong style="color:#fff;">${escapeHtml(nom)}</strong>,</p>
    <div style="color:#BFBFBF;font-size:15px;line-height:1.7;margin:0 0 28px;">${messageEnHtml(message)}</div>
    <p style="color:#8B88A8;font-size:13px;line-height:1.7;margin:0;border-top:1px solid #222;padding-top:20px;">
      Tu reçois ce message car tu es client du Shoto Manga Café. Une question ? <a href="mailto:leshotomangashop@gmail.com" style="color:#FF66C4;text-decoration:none;">leshotomangashop@gmail.com</a> · <a href="tel:0633870964" style="color:#FF66C4;text-decoration:none;">06 33 87 09 64</a>
    </p>
  </div>
  <div style="background:#0A0A0A;padding:16px 32px;border-top:1px solid #222;text-align:center;">
    <p style="color:#333;font-size:11px;margin:0;">© ${new Date().getFullYear()} Le Shoto · 23 rue Georges Clémenceau · 11000 Carcassonne</p>
  </div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"Le Shoto Manga Café" <${process.env.MAIL_USER}>`,
    to,
    subject: sujet,
    html,
  });
}

export async function sendCommandeConfirmation({
  clientEmail, clientNom, clientCode, lignes, total, noteGlobale, commandeId, lienPaiement,
}: {
  clientEmail: string; clientNom: string; clientCode: string;
  lignes: Ligne[]; total: string; noteGlobale?: string;
  commandeId: number; lienPaiement: string;
}) {
  const html = `
<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#000;font-family:'Helvetica Neue',Arial,sans-serif;">
<div style="max-width:600px;margin:0 auto;background:#111;border:1px solid #222;">
  <div style="background:linear-gradient(135deg,#80004E,#FF66C4);padding:36px;">
    <p style="color:rgba(255,255,255,0.7);font-size:11px;letter-spacing:0.4em;text-transform:uppercase;margin:0 0 6px;">⛩️ Le Shoto Manga Café</p>
    <h1 style="color:#fff;font-size:26px;font-weight:900;text-transform:uppercase;margin:0;">Commande #${commandeId}</h1>
  </div>
  <div style="padding:32px;">
    <p style="color:#BFBFBF;font-size:15px;line-height:1.7;margin:0 0 24px;">
      Bonjour <strong style="color:#fff;">${escapeHtml(clientNom)}</strong>, ta commande a bien été reçue !
    </p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
      <thead><tr>
        <th style="color:#BFBFBF;font-size:10px;letter-spacing:0.2em;text-transform:uppercase;text-align:left;padding-bottom:10px;border-bottom:1px solid #333;">Produit</th>
        <th style="color:#BFBFBF;font-size:10px;letter-spacing:0.2em;text-transform:uppercase;text-align:center;padding-bottom:10px;border-bottom:1px solid #333;">Qté</th>
        <th style="color:#BFBFBF;font-size:10px;letter-spacing:0.2em;text-transform:uppercase;text-align:right;padding-bottom:10px;border-bottom:1px solid #333;">Prix</th>
      </tr></thead>
      <tbody>${lignesHtml(lignes)}</tbody>
    </table>
    <div style="display:flex;justify-content:flex-end;margin-bottom:24px;">
      <div style="background:#1A1A1A;padding:12px 20px;text-align:right;">
        <p style="color:#BFBFBF;font-size:11px;text-transform:uppercase;letter-spacing:0.2em;margin:0 0 4px;">Total</p>
        <p style="color:#FF66C4;font-size:22px;font-weight:900;margin:0;">${total}</p>
      </div>
    </div>
    ${noteGlobale ? `<div style="background:#1A1A1A;padding:14px 18px;margin-bottom:24px;"><p style="color:#BFBFBF;font-size:11px;text-transform:uppercase;letter-spacing:0.2em;margin:0 0 4px;">Note</p><p style="color:#fff;font-size:14px;margin:0;">${escapeHtml(noteGlobale)}</p></div>` : ""}
    <div style="background:#80004E18;border:1px solid #80004E40;padding:16px 20px;margin-bottom:24px;">
      <p style="color:#BFBFBF;font-size:13px;margin:0;">Code client : <strong style="color:#FF66C4;letter-spacing:0.15em;">${escapeHtml(clientCode)}</strong></p>
    </div>
    <div style="text-align:center;margin-bottom:28px;">
      <p style="color:#BFBFBF;font-size:14px;margin:0 0 14px;">Pour finaliser, règle le montant :</p>
      <a href="${escapeHtml(lienPaiement)}" style="display:inline-block;background:linear-gradient(135deg,#80004E,#FF66C4);color:#fff;text-decoration:none;padding:14px 36px;font-size:12px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;">Payer ${total} →</a>
    </div>
    <p style="color:#BFBFBF;font-size:13px;line-height:1.7;margin:0;border-top:1px solid #222;padding-top:20px;">
      Questions ? <a href="mailto:leshotomangashop@gmail.com" style="color:#FF66C4;text-decoration:none;">leshotomangashop@gmail.com</a> · <a href="tel:0633870964" style="color:#FF66C4;text-decoration:none;">06 33 87 09 64</a>
    </p>
  </div>
  <div style="background:#0A0A0A;padding:16px 32px;border-top:1px solid #222;text-align:center;">
    <p style="color:#333;font-size:11px;margin:0;">© ${new Date().getFullYear()} Le Shoto · 23 rue Georges Clémenceau · 11000 Carcassonne</p>
  </div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"Le Shoto Manga Café" <${process.env.MAIL_USER}>`,
    to: clientEmail,
    subject: `Commande #${commandeId} confirmée · Le Shoto`,
    html,
  });
}

export async function sendCommandeNotifAdmin({
  clientNom, clientCode, clientEmail, clientTel, lignes, total, noteGlobale, commandeId, adresseLivraison,
}: {
  clientNom: string; clientCode: string; clientEmail?: string; clientTel?: string;
  lignes: Ligne[]; total: string; noteGlobale?: string; commandeId: number; adresseLivraison?: string;
}) {
  const html = `
<!DOCTYPE html><html lang="fr"><body style="margin:0;padding:0;background:#000;font-family:'Helvetica Neue',Arial,sans-serif;">
<div style="max-width:520px;margin:0 auto;background:#111;border:1px solid #222;padding:28px;">
  <p style="color:#FF66C4;font-size:11px;letter-spacing:0.3em;text-transform:uppercase;margin:0 0 6px;">⚡ Nouvelle commande</p>
  <h2 style="color:#fff;font-size:20px;font-weight:900;text-transform:uppercase;margin:0 0 20px;">Commande #${commandeId} — ${escapeHtml(clientNom)}</h2>
  <p style="color:#BFBFBF;font-size:13px;margin:0 0 4px;">Code : <strong style="color:#FF66C4;">${escapeHtml(clientCode)}</strong></p>
  ${clientEmail ? `<p style="color:#BFBFBF;font-size:13px;margin:0 0 4px;">Email : ${escapeHtml(clientEmail)}</p>` : ""}
  ${clientTel ? `<p style="color:#BFBFBF;font-size:13px;margin:0 0 16px;">Tél : ${escapeHtml(clientTel)}</p>` : "<br>"}
  <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
    <tbody>${lignesHtml(lignes)}</tbody>
  </table>
  <p style="color:#FF66C4;font-size:18px;font-weight:900;text-align:right;margin:0 0 16px;">Total : ${total}</p>
  ${noteGlobale ? `<p style="color:#BFBFBF;font-size:13px;font-style:italic;margin:0 0 16px;">Note : ${escapeHtml(noteGlobale)}</p>` : ""}
  ${adresseLivraison ? `<div style="background:#80004E18;border:1px solid #80004E40;padding:12px 16px;margin:0 0 16px;"><p style="color:#FF66C4;font-size:11px;text-transform:uppercase;letter-spacing:0.2em;margin:0 0 6px;">🚚 Livraison demandée</p><p style="color:#fff;font-size:13px;line-height:1.5;margin:0;white-space:pre-line;">${escapeHtml(adresseLivraison)}</p><p style="color:#BFBFBF;font-size:11px;margin:8px 0 0;">Frais de livraison à la charge du client — modalités à convenir par mail.</p></div>` : ""}
  <div style="text-align:center;">
    <a href="${process.env.NEXT_PUBLIC_URL ?? "http://localhost:3103"}/admin" style="display:inline-block;background:#80004E;color:#fff;text-decoration:none;padding:10px 24px;font-size:11px;font-weight:800;letter-spacing:0.15em;text-transform:uppercase;">Gérer dans l'admin →</a>
  </div>
</div>
</body></html>`;

  await transporter.sendMail({
    from: `"Le Shoto — Boutique" <${process.env.MAIL_USER}>`,
    to: process.env.MAIL_USER,
    subject: `⚡ Commande #${commandeId} — ${clientNom} (${total})`,
    html,
  });
}