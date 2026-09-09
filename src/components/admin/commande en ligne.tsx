"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { COLORS, POINTS_BON, VALEUR_BON } from "@/constants";
import { get } from "http";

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

const STATUT_OPTIONS = [
  { value: "en_attente",     label: "En attente",      color: C.warning },
  { value: "confirmee",      label: "Confirmée",        color: C.rose },
  { value: "en_preparation", label: "En préparation",   color: "#5B8EFF" },
  { value: "prete",          label: "Prête",            color: C.success },
  { value: "recuperee",      label: "Récupérée ✓",      color: "#4FD080" },
  { value: "annulee",        label: "Annulée",          color: C.error },
];

interface Client {
  id: number;
  code: string;
  nomPrenom: string;
  points: number | null;
  bonus: string | null;
  tel: string | null;
  email: string | null;
  achats: string | null;
  createdAt: string;
}

interface CommandeLigne {
  produit: string;
  modele: string | null;
  quantite: number;
  prix: string;
  noteClient: string | null;
}

interface Commande {
  id: number;
  clientCode: string;
  clientNom: string;
  clientEmail: string | null;
  clientTel: string | null;
  total: string;
  statut: string;
  noteGlobale: string | null;
  createdAt: string;
  lignes: CommandeLigne[];
}

type Tab = "dashboard" | "clients" | "commandes en ligne" | "commandes" | "points";

function StatCard({ label, value, color, sub }: { label: string; value: string | number; color: string; sub?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "20px 22px" }}>
      <p style={{ color: C.gris, fontSize: 10, letterSpacing: "0.25em", textTransform: "uppercase", margin: "0 0 6px" }}>{label}</p>
      <p style={{ color, fontWeight: 900, fontSize: 30, margin: "0 0 2px", letterSpacing: "-0.02em" }}>{value}</p>
      {sub && <p style={{ color: "#444", fontSize: 11, margin: 0 }}>{sub}</p>}
    </motion.div>
  );
}

export const CommandesEnLigne = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [clients, setClients] = useState<Client[]>([]);
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ nom: "", prenom: "", tel: "", email: "" });
  const [creating, setCreating] = useState(false);
  const [newCode, setNewCode] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [updatingStatut, setUpdatingStatut] = useState<number | null>(null);
  const [statutFeedback, setStatutFeedback] = useState<{ id: number; msg: string; pts?: number } | null>(null);
  const [pointsForm, setPointsForm] = useState({ clientId: "", operation: "ajouter", montant: "", raison: "" });
  const [pointsResult, setPointsResult] = useState<{ delta: string; nouveauTotal: number; code: string; bonDachatDisponibles: number } | null>(null);
  const [pointsError, setPointsError] = useState("");
  const [pointsLoading, setPointsLoading] = useState(false);
  const [bonsForm, setBonsForm] = useState({ clientId: "", operation: "ajouter", montant: "", raison: "" });
  const [bonsResult, setBonsResult] = useState<{ delta: string; nouveauTotal: number; code: string; bonDachatDisponibles: number } | null>(null);
  const [bonsError, setBonsError] = useState("");
  const [bonsLoading, setBonsLoading] = useState(false);
  const [statutFilter, setStatutFilter] = useState("tous");
  const router = useRouter();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [cr, cmr] = await Promise.all([
        fetch("/api/clients"),
        fetch("/api/commandes/admin"),
      ]);
      if (cr.ok) { const d = await cr.json(); setClients(d.clients ?? []); }
      if (cmr.ok) { const d = await cmr.json(); setCommandes(d.commandes ?? []); }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => {
      if (!r.ok) { router.replace("/login"); return; }
      const d = await r.json();
      if (!d.isAdmin) { router.replace("/compte"); return; }
      fetchData();
    }).catch(() => router.replace("/login"));
  }, [router, fetchData]);

  const handleCreate = async () => {
    if (!form.nom.trim() || !form.prenom.trim()) { setFormError("Nom et prénom obligatoires."); return; }
    setCreating(true); setFormError(""); setNewCode(null);
    try {
      const r = await fetch("/api/clients/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const d = await r.json();
      if (!r.ok) { setFormError(d.error ?? "Erreur"); setCreating(false); return; }
      setNewCode(d.code);
      setForm({ nom: "", prenom: "", tel: "", email: "" });
      fetchData();
    } catch { setFormError("Erreur serveur."); }
    finally { setCreating(false); }
  };

  const handleStatut = async (id: number, statut: string) => {
    setUpdatingStatut(id);
    setStatutFeedback(null);
    const r = await fetch("/api/commandes/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, statut }),
    });
    const data = await r.json();
    setCommandes((prev) => prev.map((c) => c.id === id ? { ...c, statut } : c));
    if (data.pointsCredites) {
      setStatutFeedback({ id, msg: `+${data.pointsCredites} pts crédités à ${data.commande?.clientNom ?? ""}`, pts: data.pointsCredites });
      fetchData();
    }
    setUpdatingStatut(null);
    setTimeout(() => setStatutFeedback(null), 4000);
  };

  const handlebnosetpoints = async () => {
    if (!pointsForm.clientId || !pointsForm.montant) { setPointsError("Sélectionne un client et un montant."); return; }
    setPointsLoading(true); setPointsError(""); setPointsResult(null);
    try {
      const r = await fetch("/api/clients/points", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId: parseInt(pointsForm.clientId), operation: pointsForm.operation, montant: pointsForm.montant, raison: pointsForm.raison }),
      });
      const d = await r.json();
      if (!r.ok) { setPointsError(d.error ?? "Erreur"); setPointsLoading(false); return; }
      setPointsResult(d);
      setClients((prev) => prev.map((c) => c.id === parseInt(pointsForm.clientId) ? { ...c, points: d.nouveauTotal.toString() } : c));
      setPointsForm((p) => ({ ...p, montant: "", raison: "" }));
    } catch { setPointsError("Erreur serveur."); }
    finally { setPointsLoading(false); }

    if (!bonsForm.clientId || !bonsForm.montant) { setBonsError("Sélectionne un client et un montant."); return; }
    setBonsLoading(true); setBonsError(""); setBonsResult(null);
    try {
      const r = await fetch("/api/clients/bons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId: parseInt(bonsForm.clientId), operation: bonsForm.operation, montant: bonsForm.montant, raison: bonsForm.raison }),
      });
      const d = await r.json();
      if (!r.ok) { setBonsError(d.error ?? "Erreur"); setBonsLoading(false); return; }
      setBonsResult(d);
      setClients((prev) => prev.map((c) => c.id === parseInt(bonsForm.clientId) ? { ...c, points: d.nouveauTotal.toString() } : c));
      setBonsForm((p) => ({ ...p, montant: "", raison: "" }));
    } catch { setBonsError("Erreur serveur."); }
    finally { setBonsLoading(false); }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString("fr-FR");
  const formatDateFull = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const getPts = (c: Client) => c.points || 0;
  const getClient = (id: number) => clients.find((c) => c.id === id);
  const totalPts = clients.reduce((a, c) => a + getPts(c), 0);
  const totalCA = commandes.filter((c) => c.statut === "recuperee").reduce((a, c) => a + parseFloat(c.total.replace(",", ".").replace("€", "").trim()), 0);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);

  useEffect(() => {
    if (clientSearch) {
      const results = clients.filter((c) =>
        c.nomPrenom.toLowerCase().includes(clientSearch.toLowerCase()) ||
        c.id === parseInt(clientSearch) ||
        c.code.toLowerCase().includes(clientSearch.toLowerCase()) ||
        (c.email ?? "").toLowerCase().includes(clientSearch.toLowerCase())
      );
      
      setFilteredClients(results);
    } else {
      // Réinitialiser la liste de résultats si la recherche est vide
      setFilteredClients([]);
    }
  }, [clientSearch]);

  
  const filteredCommandes = commandes
    .filter((c) => statutFilter === "tous" || c.statut === statutFilter)
    .filter((c) =>
      c.clientNom.toLowerCase().includes(search.toLowerCase()) ||
      c.clientCode.toLowerCase().includes(search.toLowerCase()) ||
      String(c.id).includes(search)
    );

  const TABS: { key: Tab; label: string }[] = [
    { key: "dashboard", label: "Dashboard" },
    { key: "clients", label: `Clients (${clients.length})` },
    { key: "commandes en ligne", label: `commandes en ligne (${commandes.length})` },
    { key: "commandes", label: `Commandes (${commandes.length})` },
    { key: "points", label: "Points fidélité" },
  ];

  return (
    <>
        <motion.div key="commandes en ligne" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} style={{ paddingTop: 32 }}>

              <AnimatePresence>
                {statutFeedback && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ background: `${C.success}15`, border: `1px solid ${C.success}40`, padding: "12px 20px", marginBottom: 20, display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ color: C.success, fontSize: 18 }}>✓</span>
                    <p style={{ color: C.success, fontWeight: 700, fontSize: 13, margin: 0 }}>{statutFeedback.msg}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {[{ value: "tous", label: "Toutes" }, ...STATUT_OPTIONS.map((s) => ({ value: s.value, label: s.label }))].map((f) => (
                    <button key={f.value} onClick={() => setStatutFilter(f.value)} style={{ background: statutFilter === f.value ? C.bordeaux : C.grisDark, border: `1px solid ${statutFilter === f.value ? C.bordeaux : C.border}`, color: statutFilter === f.value ? C.blanc : C.gris, padding: "7px 14px", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s" }}>
                      {f.label}
                    </button>
                  ))}
                </div>
                <input type="text" placeholder="Nom, code, #ID…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ background: C.grisDark, border: `1px solid ${C.border}`, color: C.blanc, padding: "9px 14px", fontSize: 13, fontFamily: "inherit", outline: "none", width: 220 }} onFocus={(e) => { e.currentTarget.style.borderColor = C.rose; }} onBlur={(e) => { e.currentTarget.style.borderColor = C.border; }} />
              </div>

              {filteredCommandes.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px 0", color: C.gris, fontSize: 13 }}>Aucune commande.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {filteredCommandes.map((cmd, i) => {
                    const statOpt = STATUT_OPTIONS.find((s) => s.value === cmd.statut);
                    const ptsGagnes = cmd.statut === "recuperee" ? Math.floor(parseFloat(cmd.total.replace(",", ".").replace("€", "").trim())) : 0;
                    return (
                      <motion.div key={cmd.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} style={{ background: C.grisDark, border: `1px solid ${cmd.statut === "en_attente" ? C.warning + "40" : C.border}`, padding: "18px 22px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
                          <div>
                            <p style={{ color: C.gris, fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", margin: "0 0 3px" }}>
                              #{cmd.id} · {formatDateFull(cmd.createdAt)}
                            </p>
                            <p style={{ color: C.blanc, fontWeight: 800, fontSize: 15, margin: "0 0 2px" }}>
                              {cmd.clientNom}
                              <span style={{ color: C.rose, fontWeight: 700, fontSize: 12, marginLeft: 8 }}>({cmd.clientCode})</span>
                            </p>
                            <div style={{ display: "flex", gap: 12 }}>
                              {cmd.clientEmail && <span style={{ color: "#444", fontSize: 11 }}>{cmd.clientEmail}</span>}
                              {cmd.clientTel && <span style={{ color: "#444", fontSize: 11 }}>{cmd.clientTel}</span>}
                            </div>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
                            <span style={{ color: C.rose, fontWeight: 900, fontSize: 20 }}>{cmd.total}</span>
                            <select
                              value={cmd.statut}
                              onChange={(e) => handleStatut(cmd.id, e.target.value)}
                              disabled={updatingStatut === cmd.id}
                              style={{ background: `${statOpt?.color ?? C.gris}18`, border: `1px solid ${statOpt?.color ?? C.border}50`, color: statOpt?.color ?? C.blanc, padding: "7px 12px", fontSize: 11, fontFamily: "inherit", outline: "none", cursor: "pointer", fontWeight: 700, letterSpacing: "0.05em" }}
                            >
                              {STATUT_OPTIONS.map((s) => (
                                <option key={s.value} value={s.value} style={{ background: C.grisDark, color: C.blanc }}>{s.label}</option>
                              ))}
                            </select>
                            {updatingStatut === cmd.id && (
                              <motion.span animate={{ opacity: [1, 0.4, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} style={{ color: C.gris, fontSize: 11 }}>Mise à jour…</motion.span>
                            )}
                          </div>
                        </div>

                        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 10 }}>
                          {cmd.lignes?.map((l, li) => (
                            <div key={li} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", fontSize: 12 }}>
                              <span style={{ color: C.gris }}>{l.produit}{l.modele ? ` (${l.modele})` : ""} ×{l.quantite}{l.noteClient ? ` — ${l.noteClient}` : ""}</span>
                              <span style={{ color: C.blanc, fontWeight: 600 }}>{l.prix}</span>
                            </div>
                          ))}
                          {cmd.noteGlobale && (
                            <p style={{ color: C.gris, fontSize: 12, fontStyle: "italic", margin: "6px 0 0" }}>« {cmd.noteGlobale} »</p>
                          )}
                        </div>

                        {ptsGagnes > 0 && (
                          <div style={{ marginTop: 10, paddingTop: 8, borderTop: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ color: C.success, fontSize: 12, fontWeight: 700 }}>✓ +{ptsGagnes} pts crédités</span>
                            <span style={{ color: "#444", fontSize: 11 }}>— 1pt/€ dépensé</span>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
    </>
  );
}