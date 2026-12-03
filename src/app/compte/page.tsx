"use client";

import { useCallback, useEffect, useState, type KeyboardEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { POINTS_BON, VALEUR_BON } from "@/constants";
import { formatPrice } from "@/lib/catalog";
import { pointsFromCents } from "@/lib/loyalty";
import type { ClientDTO, CommandeDTO, OrderStatus } from "@/types/api";

const C = {
  black: "#000000",
  rose: "#FF66C4",
  bordeaux: "#80004E",
  gris: "#BFBFBF",
  blanc: "#FFFFFF",
  grisDark: "#111111",
  grisMid: "#1A1A1A",
  border: "#222222",
  success: "#4FD080",
  warning: "#F0C040",
  error: "#FF4444",
};

const STATUT_LABELS: Record<OrderStatus, { label: string; color: string }> = {
  en_attente: { label: "En attente", color: C.warning },
  confirmee: { label: "Confirmée", color: C.rose },
  en_preparation: { label: "En préparation", color: "#5B8EFF" },
  prete: { label: "Prête à retirer", color: C.success },
  recuperee: { label: "Récupérée", color: "#555" },
  annulee: { label: "Annulée", color: C.error },
};

const TABS = [
  { key: "infos", label: "Informations" },
  { key: "commandes", label: "Commandes" },
  { key: "fidelite", label: "Programme fidélité" },
] as const;

type TabKey = (typeof TABS)[number]["key"];
type ClientData = Omit<ClientDTO, "pointsTotal"> & {
  pointsTotal?: number;
  totalpoints?: number;
};

interface MeResponse {
  client?: ClientData;
  isAdmin?: boolean;
  isCompta?: boolean;
  error?: string;
}

interface CommandesResponse {
  commandes?: CommandeDTO[];
  error?: string;
}

function Badge({ statut }: { statut: string }) {
  const s = STATUT_LABELS[statut as OrderStatus] ?? { label: statut, color: C.gris };
  return (
    <span style={{ background: `${s.color}18`, border: `1px solid ${s.color}50`, color: s.color, fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", padding: "3px 10px", whiteSpace: "nowrap" }}>
      {s.label}
    </span>
  );
}

const getInitials = (name: string) => name.trim().split(" ").map((part) => part[0]?.toUpperCase() ?? "").join("").slice(0, 2);
const formatDate = (date: string) => new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const formatDateShort = (date: string) => new Date(date).toLocaleDateString("fr-FR");

export default function ComptePage() {
  const [client, setClient] = useState<ClientData | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isCompta, setIsCompta] = useState(false);
  const [commandes, setCommandes] = useState<CommandeDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("infos");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [ordersError, setOrdersError] = useState("");
  const router = useRouter();

  const loadClient = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me");
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data = (await response.json().catch(() => null)) as MeResponse | null;
      if (!response.ok || !data?.client) {
        setError(data?.error ?? "Impossible de charger les informations du compte.");
        return;
      }
      setClient(data.client);
      setIsAdmin(Boolean(data.isAdmin));
      setIsCompta(Boolean(data.isCompta));
    } catch {
      setError("Impossible de contacter le serveur. Vérifie ta connexion puis réessaie.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  const loadCommandes = useCallback(async () => {
    try {
      const response = await fetch("/api/commandes");
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data = (await response.json().catch(() => null)) as CommandesResponse | null;
      if (!response.ok) {
        setOrdersError(data?.error ?? "Impossible de charger tes commandes.");
        return;
      }
      setCommandes(data?.commandes ?? []);
    } catch {
      setOrdersError("Impossible de contacter le serveur pour charger tes commandes.");
    } finally {
      setOrdersLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadClient();
      void loadCommandes();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [loadClient, loadCommandes]);

  const retryClient = () => {
    setLoading(true);
    setError("");
    void loadClient();
  };

  const retryCommandes = () => {
    setOrdersLoading(true);
    setOrdersError("");
    void loadCommandes();
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      router.push("/login");
    } catch {
      setError("La déconnexion a échoué. Réessaie dans un instant.");
    } finally {
      setLoggingOut(false);
    }
  };

  const copyCode = async () => {
    if (!client) return;
    try {
      await navigator.clipboard.writeText(client.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Impossible de copier le code automatiquement. Sélectionne-le pour le copier.");
    }
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + TABS.length) % TABS.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = TABS.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextTab = TABS[nextIndex].key;
    setActiveTab(nextTab);
    document.getElementById(`compte-tab-${nextTab}`)?.focus();
  };

  const pointsNum = client?.points ?? 0;
  const bonsDispos = Math.floor(pointsNum / POINTS_BON);
  const pointsRestants = pointsNum % POINTS_BON;
  const progressPct = (pointsRestants / POINTS_BON) * 100;
  const pointsToNext = POINTS_BON - pointsRestants;

  if (loading) {
    return (
      <div role="status" aria-live="polite" style={{ minHeight: "100vh", background: C.black, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
        <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.2 }} style={{ color: C.gris, fontSize: 13, letterSpacing: "0.3em", textTransform: "uppercase" }}>Chargement…</motion.div>
      </div>
    );
  }

  if (!client) {
    return (
      <main style={{ minHeight: "100vh", background: C.black, color: C.blanc, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
        <div style={{ maxWidth: 440, textAlign: "center" }}>
          <p role="alert" style={{ color: C.error, lineHeight: 1.6 }}>{error || "Impossible d’afficher ce compte."}</p>
          <button type="button" onClick={retryClient} style={{ background: C.bordeaux, color: C.blanc, border: "none", padding: "12px 22px", font: "inherit", fontWeight: 700, cursor: "pointer", marginRight: 10 }}>Réessayer</button>
          <Link href="/login" style={{ color: C.rose }}>Retour à la connexion</Link>
        </div>
      </main>
    );
  }

  const stats = [
    { label: "Points", value: String(pointsNum), color: C.rose },
    { label: `Bons ${VALEUR_BON}€`, value: String(bonsDispos), color: bonsDispos > 0 ? C.success : C.gris },
    { label: "Commandes", value: String(commandes.length), color: C.gris },
    { label: "Achats validés", value: String(client.achats), color: C.gris },
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.black, fontFamily: "'Helvetica Neue', Arial, sans-serif", color: C.blanc }}>
      <nav aria-label="Navigation du compte" style={{ position: "sticky", top: 0, zIndex: 100, background: "rgba(0,0,0,0.92)", backdropFilter: "blur(12px)", borderBottom: `1px solid ${C.border}`, padding: "0 clamp(16px, 4vw, 32px)", minHeight: 60, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <Link href="/" style={{ textDecoration: "none", fontWeight: 900, fontSize: 18, color: C.blanc, letterSpacing: "0.05em", whiteSpace: "nowrap" }}>
          Le SHOTO<span style={{ color: C.rose }}>.</span>
        </Link>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end", padding: "8px 0" }}>
          {isAdmin && <Link href="/admin" style={{ color: C.rose, textDecoration: "none", fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", border: `1px solid ${C.rose}`, padding: "6px 14px" }}>Admin</Link>}
          {isCompta && <Link href="/compta" style={{ color: C.success, textDecoration: "none", fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", border: `1px solid ${C.success}`, padding: "6px 14px" }}>Comptable</Link>}
          <motion.button type="button" onClick={() => void handleLogout()} disabled={loggingOut} whileTap={{ scale: 0.97 }} style={{ background: "transparent", color: C.gris, border: `1px solid ${C.border}`, padding: "7px 16px", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", cursor: loggingOut ? "wait" : "pointer", fontFamily: "inherit" }}>
            {loggingOut ? "Déconnexion…" : "Déconnexion"}
          </motion.button>
        </div>
      </nav>

      <main style={{ maxWidth: 1000, margin: "0 auto", padding: "clamp(32px, 6vw, 60px) clamp(16px, 4vw, 32px)" }}>
        {error && <p role="alert" style={{ color: C.error, background: `${C.error}12`, border: `1px solid ${C.error}40`, padding: 12, marginBottom: 24 }}>{error}</p>}

        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 40, flexWrap: "wrap" }}>
          <div aria-hidden="true" style={{ width: 72, height: 72, borderRadius: "50%", background: `linear-gradient(135deg, ${C.bordeaux}, ${C.rose})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 900, color: C.blanc, flexShrink: 0 }}>
            {getInitials(client.nomPrenom)}
          </div>
          <div style={{ minWidth: 0 }}>
            <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.4em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 4px" }}>— Mon compte</p>
            <h1 style={{ fontSize: "clamp(22px, 4vw, 44px)", fontWeight: 900, textTransform: "uppercase", letterSpacing: "-0.03em", lineHeight: 1, margin: "0 0 8px", overflowWrap: "anywhere" }}>{client.nomPrenom}</h1>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "4px 12px", fontSize: 14, fontWeight: 700, letterSpacing: "0.2em", color: C.rose }}>{client.code}</span>
              <motion.button type="button" aria-label={`Copier le code client ${client.code}`} onClick={() => void copyCode()} whileTap={{ scale: 0.95 }} style={{ background: "none", border: "none", cursor: "pointer", color: copied ? C.success : C.gris, fontSize: 12, fontFamily: "inherit", padding: 6 }}>
                {copied ? "✓ Copié" : "Copier"}
              </motion.button>
              <span aria-live="polite" className="sr-only">{copied ? "Code client copié" : ""}</span>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4" style={{ gap: 12, marginBottom: 32 }}>
          {stats.map((stat) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ background: C.grisDark, border: `1px solid ${stat.label === `Bons ${VALEUR_BON}€` && bonsDispos > 0 ? C.success : C.border}`, padding: 20 }}>
              <p style={{ color: C.gris, fontSize: 10, letterSpacing: "0.3em", textTransform: "uppercase", margin: "0 0 6px", fontWeight: 600 }}>{stat.label}</p>
              <p style={{ color: stat.color, fontWeight: 900, fontSize: 28, margin: 0 }}>{stat.value}</p>
            </motion.div>
          ))}
        </div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "20px 24px", marginBottom: 40 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
            <div>
              <p style={{ color: C.gris, fontSize: 11, letterSpacing: "0.25em", textTransform: "uppercase", fontWeight: 600, margin: "0 0 2px" }}>Progression fidélité</p>
              <p style={{ color: C.gris, fontSize: 11, margin: 0 }}>1€ dépensé = 1 point · {POINTS_BON} pts = {VALEUR_BON}€ de bon d&apos;achat</p>
            </div>
            <p style={{ color: C.rose, fontSize: 12, fontWeight: 700, margin: 0 }}>{pointsRestants} / {POINTS_BON} pts · encore {pointsToNext} pts</p>
          </div>
          <div role="progressbar" aria-label="Progression vers le prochain bon d’achat" aria-valuemin={0} aria-valuemax={POINTS_BON} aria-valuenow={pointsRestants} style={{ background: C.grisMid, borderRadius: 2, height: 6, overflow: "hidden" }}>
            <motion.div initial={{ width: 0 }} animate={{ width: `${progressPct}%` }} transition={{ duration: 1.2, delay: 0.4, ease: [0.22, 1, 0.36, 1] }} style={{ height: "100%", background: `linear-gradient(90deg, ${C.bordeaux}, ${C.rose})` }} />
          </div>
          {bonsDispos > 0 && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between" style={{ marginTop: 14, background: `${C.success}12`, border: `1px solid ${C.success}40`, padding: "12px 16px" }}>
              <p style={{ color: C.success, fontWeight: 700, fontSize: 13, margin: 0 }}>🎉 Tu as {bonsDispos} bon{bonsDispos > 1 ? "s" : ""} d&apos;achat de {VALEUR_BON}€ disponible{bonsDispos > 1 ? "s" : ""} !</p>
              <p style={{ color: C.gris, fontSize: 12, margin: 0 }}>Présente ton code <strong style={{ color: C.rose }}>{client.code}</strong></p>
            </motion.div>
          )}
        </motion.div>

        <div role="tablist" aria-label="Sections du compte" className="flex overflow-x-auto" style={{ gap: 0, borderBottom: `1px solid ${C.border}` }}>
          {TABS.map((tab, index) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                id={`compte-tab-${tab.key}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`compte-panel-${tab.key}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.key)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                style={{ flexShrink: 0, background: "none", border: "none", borderBottom: `2px solid ${selected ? C.rose : "transparent"}`, color: selected ? C.rose : C.gris, padding: "12px clamp(12px, 3vw, 24px)", fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", cursor: "pointer", fontFamily: "inherit", marginBottom: -1, transition: "color 0.2s", whiteSpace: "nowrap" }}
              >
                {tab.key === "commandes" ? `Commandes (${commandes.length})` : tab.label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "infos" && (
            <motion.div key="infos" id="compte-panel-infos" role="tabpanel" aria-labelledby="compte-tab-infos" tabIndex={0} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} style={{ paddingTop: 28 }}>
              <div className="grid grid-cols-1 md:grid-cols-2" style={{ gap: 20 }}>
                <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "clamp(20px, 4vw, 28px)" }}>
                  <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 20px" }}>Mes infos</p>
                  {[
                    { label: "Code client", value: client.code },
                    ...(client.tel ? [{ label: "Téléphone", value: client.tel }] : []),
                    ...(client.email ? [{ label: "Email", value: client.email }] : []),
                    { label: "Membre depuis", value: formatDate(client.createdAt) },
                  ].map((row) => (
                    <div key={row.label} style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", padding: "12px 0", borderBottom: `1px solid ${C.border}` }}>
                      <span style={{ color: C.gris, fontSize: 13 }}>{row.label}</span>
                      <span style={{ color: C.blanc, fontSize: 13, fontWeight: 700, overflowWrap: "anywhere" }}>{row.value}</span>
                    </div>
                  ))}
                </div>
                <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "clamp(20px, 4vw, 28px)" }}>
                  <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 20px" }}>Accès rapide</p>
                  <motion.div whileHover={{ x: 6 }}>
                    <Link href="/" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "13px 16px", border: `1px solid ${C.border}`, textDecoration: "none", color: C.blanc, fontSize: 13, fontWeight: 600 }}>
                      Retour accueil <span style={{ color: C.rose }}>→</span>
                    </Link>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "commandes" && (
            <motion.div key="commandes" id="compte-panel-commandes" role="tabpanel" aria-labelledby="compte-tab-commandes" tabIndex={0} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} style={{ paddingTop: 28 }}>
              {ordersLoading ? (
                <p role="status" aria-live="polite" style={{ color: C.gris, textAlign: "center", padding: "60px 0" }}>Chargement des commandes…</p>
              ) : ordersError ? (
                <div role="alert" style={{ textAlign: "center", padding: "48px 0" }}>
                  <p style={{ color: C.error }}>{ordersError}</p>
                  <button type="button" onClick={retryCommandes} style={{ background: C.bordeaux, color: C.blanc, border: "none", padding: "12px 22px", font: "inherit", fontWeight: 700, cursor: "pointer" }}>Recharger les commandes</button>
                </div>
              ) : commandes.length === 0 ? (
                <div style={{ textAlign: "center", padding: "80px 0" }}>
                  <div aria-hidden="true" style={{ fontSize: 48, marginBottom: 16 }}>📦</div>
                  <p style={{ color: C.gris, fontSize: 15, margin: "0 0 24px" }}>Aucune commande pour l&apos;instant.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {commandes.map((cmd, index) => (
                    <motion.article key={cmd.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "20px clamp(16px, 3vw, 24px)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                        <div>
                          <p style={{ color: C.gris, fontSize: 11, letterSpacing: "0.15em", textTransform: "uppercase", margin: "0 0 4px" }}>Commande #{cmd.id} · {formatDateShort(cmd.createdAt)}</p>
                          <h2 style={{ color: C.blanc, fontWeight: 800, fontSize: 15, margin: 0 }}>{cmd.lignes.length > 0 ? `${cmd.lignes.length} article${cmd.lignes.length > 1 ? "s" : ""}` : "Commande"}</h2>
                        </div>
                        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                          <Badge statut={cmd.statut} />
                          <span style={{ color: C.rose, fontWeight: 900, fontSize: 18 }}>{formatPrice(cmd.total)}</span>
                        </div>
                      </div>
                      {cmd.lignes.length > 0 && (
                        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 10, marginBottom: 10 }}>
                          {cmd.lignes.map((ligne, ligneIndex) => (
                            <div key={ligne.id ?? ligneIndex} style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "3px 0", fontSize: 12 }}>
                              <span style={{ color: C.gris }}>{ligne.produit}{ligne.modele ? ` (${ligne.modele})` : ""} ×{ligne.quantite}</span>
                              <span style={{ color: C.blanc, fontWeight: 600, whiteSpace: "nowrap" }}>{formatPrice(ligne.prix)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {cmd.noteGlobale && <p style={{ color: C.gris, fontSize: 12, fontStyle: "italic", margin: "0 0 10px" }}>« {cmd.noteGlobale} »</p>}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                        <div>{cmd.statut === "recuperee" && <span style={{ color: C.success, fontSize: 12, fontWeight: 600 }}>✓ +{pointsFromCents(cmd.total)} pts crédités</span>}</div>
                        {cmd.statut === "en_attente" && cmd.lienPaiement && (
                          <a href={cmd.lienPaiement} target="_blank" rel="noopener noreferrer" style={{ background: C.bordeaux, color: C.blanc, textDecoration: "none", padding: "8px 18px", fontSize: 11, fontWeight: 800, letterSpacing: "0.15em", textTransform: "uppercase" }}>Payer →</a>
                        )}
                      </div>
                    </motion.article>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "fidelite" && (
            <motion.div key="fidelite" id="compte-panel-fidelite" role="tabpanel" aria-labelledby="compte-tab-fidelite" tabIndex={0} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} style={{ paddingTop: 28 }}>
              <div className="grid grid-cols-1 md:grid-cols-2" style={{ gap: 20 }}>
                <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "clamp(20px, 4vw, 32px)" }}>
                  <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 24px" }}>Ton solde</p>
                  <div style={{ textAlign: "center", marginBottom: 28 }}>
                    <p style={{ color: C.rose, fontWeight: 900, fontSize: 56, margin: "0 0 4px", letterSpacing: "-0.04em" }}>{pointsNum}</p>
                    <p style={{ color: C.gris, fontSize: 13, margin: 0, letterSpacing: "0.1em", textTransform: "uppercase" }}>points fidélité</p>
                  </div>
                  <div role="progressbar" aria-label="Progression fidélité" aria-valuemin={0} aria-valuemax={POINTS_BON} aria-valuenow={pointsRestants} style={{ background: C.grisMid, borderRadius: 2, height: 8, overflow: "hidden", marginBottom: 10 }}>
                    <motion.div initial={{ width: 0 }} animate={{ width: `${progressPct}%` }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} style={{ height: "100%", background: `linear-gradient(90deg, ${C.bordeaux}, ${C.rose})` }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, gap: 8 }}>
                    <span style={{ color: C.gris, fontSize: 11 }}>{pointsRestants} pts</span>
                    <span style={{ color: C.gris, fontSize: 11 }}>{POINTS_BON} pts = {VALEUR_BON}€</span>
                  </div>
                  <div style={{ background: C.grisMid, padding: 16, textAlign: "center" }}>
                    <p style={{ color: C.gris, fontSize: 12, margin: "0 0 4px" }}>Prochain bon d&apos;achat dans</p>
                    <p style={{ color: C.rose, fontWeight: 900, fontSize: 24, margin: 0 }}>{pointsToNext} pts</p>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  {bonsDispos > 0 && (
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} style={{ background: `linear-gradient(135deg, ${C.bordeaux}88, ${C.rose}44)`, border: `1px solid ${C.rose}50`, padding: 24 }}>
                      <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 8px" }}>🎉 Bon d&apos;achat disponible</p>
                      <p style={{ color: C.blanc, fontWeight: 900, fontSize: 28, margin: "0 0 4px" }}>{bonsDispos} × {VALEUR_BON}€</p>
                      <p style={{ color: C.gris, fontSize: 13, margin: "0 0 12px" }}>Présente ton code en boutique pour l&apos;utiliser.</p>
                      <div style={{ background: "rgba(0,0,0,0.3)", padding: "8px 14px", display: "inline-block" }}><span style={{ color: C.rose, fontWeight: 900, letterSpacing: "0.2em" }}>{client.code}</span></div>
                    </motion.div>
                  )}

                  <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: 24 }}>
                    <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 16px" }}>Comment ça marche</p>
                    {[
                      { icon: "🛒", text: "Tu achètes en boutique ou en ligne" },
                      { icon: "💰", text: "Tu gagnes 1 point par euro dépensé" },
                      { icon: "🎁", text: `${POINTS_BON} points = ${VALEUR_BON}€ de bon d'achat` },
                      { icon: "📱", text: "Présente ton code à la caisse pour cumuler" },
                    ].map((item, index) => (
                      <motion.div key={item.text} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.08 }} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "10px 0", borderBottom: index < 3 ? `1px solid ${C.border}` : "none" }}>
                        <span aria-hidden="true" style={{ fontSize: 18, flexShrink: 0 }}>{item.icon}</span>
                        <span style={{ color: C.gris, fontSize: 13, lineHeight: 1.5 }}>{item.text}</span>
                      </motion.div>
                    ))}
                  </div>

                  <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "20px 24px" }}>
                    <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 12px" }}>Utiliser le bon d&apos;achat</p>
                    <p style={{ color: C.gris, fontSize: 13, lineHeight: 1.6, margin: "0 0 8px" }}>Option 1 : 1 manga (6,99€–8,99€) + 1 boisson</p>
                    <p style={{ color: C.gris, fontSize: 13, lineHeight: 1.6, margin: 0 }}>Option 2 : 2 mangas (~4€ économisés)</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
