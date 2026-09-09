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

export const Dashboard = () => {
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
        <motion.div key="dashboard" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} style={{ paddingTop: 32 }}>
              <div className="max-md:hidden md:grid relative" style={{ gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 40 }}>
                <StatCard label="Clients" value={clients.length} color={C.rose} />
                <StatCard label="Commandes totales" value={commandes.length} color="#5B8EFF" />
                <StatCard label="En attente" value={commandes.filter((c) => c.statut === "en_attente").length} color={C.warning} />
                <StatCard label="CA validé" value={`${totalCA.toFixed(2).replace(".", ",")}€`} color={C.success} sub="Commandes récupérées" />
              </div>
              <div className="max-md:grid md:hidden" style={{ gridTemplateColumns: "repeat(2, 1fr)", gap: 14, marginBottom: 40 }}>
                <StatCard label="Clients" value={clients.length} color={C.rose} />
                <StatCard label="Commandes totales" value={commandes.length} color="#5B8EFF" />
                <StatCard label="En attente" value={commandes.filter((c) => c.statut === "en_attente").length} color={C.warning} />
                <StatCard label="CA validé" value={`${totalCA.toFixed(2).replace(".", ",")}€`} color={C.success} sub="Commandes récupérées" />
              </div>

              <div className="max-md:hidden md:grid relative" style={{ gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 40 }}>
                <StatCard label="Bons actifs" value={clients.reduce((a, c) => a + Math.floor(getPts(c) / POINTS_BON), 0)} color={C.warning} sub={`${POINTS_BON} pts = ${VALEUR_BON}€`} />
                <StatCard label="Prêtes à retirer" value={commandes.filter((c) => c.statut === "prete").length} color={C.success} />
                <StatCard label="Annulées" value={commandes.filter((c) => c.statut === "annulee").length} color={C.error} />
              </div>
              <div className="max-md:grid md:hidden" style={{ gridTemplateColumns: "repeat(2, 1fr)", gap: 14, marginBottom: 40 }}>
                <StatCard label="Bons actifs" value={clients.reduce((a, c) => a + Math.floor(getPts(c) / POINTS_BON), 0)} color={C.warning} sub={`${POINTS_BON} pts = ${VALEUR_BON}€`} />
                <StatCard label="Prêtes à retirer" value={commandes.filter((c) => c.statut === "prete").length} color={C.success} />
                <StatCard label="Annulées" value={commandes.filter((c) => c.statut === "annulee").length} color={C.error} />
              </div>

              <div className="max-md:hidden md:grid relative" style={{ gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "24px" }}>
                  <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 16px" }}>
                    Dernières commandes
                  </p>
                  {commandes.slice(0, 6).map((c) => {
                    const s = STATUT_OPTIONS.find((s) => s.value === c.statut);
                    return (
                      <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                        <div>
                          <p style={{ color: C.blanc, fontSize: 13, fontWeight: 700, margin: "0 0 2px" }}>{c.clientNom} <span style={{ color: C.gris, fontWeight: 400 }}>#{c.id}</span></p>
                          <p style={{ color: "#444", fontSize: 11, margin: 0 }}>{formatDate(c.createdAt)}</p>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <p style={{ color: C.rose, fontWeight: 900, fontSize: 14, margin: "0 0 2px" }}>{c.total}</p>
                          <span style={{ background: `${s?.color ?? C.gris}20`, color: s?.color ?? C.gris, fontSize: 9, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", padding: "2px 8px" }}>
                            {s?.label ?? c.statut}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  <button onClick={() => setActiveTab("commandes")} style={{ marginTop: 14, background: "none", border: "none", color: C.rose, fontSize: 11, cursor: "pointer", fontFamily: "inherit", letterSpacing: "0.1em", textTransform: "uppercase", padding: 0, fontWeight: 700 }}>
                    Voir tout →
                  </button>
                </div>

                <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "24px" }}>
                  <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 16px" }}>
                    Top fidélité
                  </p>
                  {[...clients]
                    .sort((a, b) => getPts(b) - getPts(a))
                    .slice(0, 8)
                    .map((c, i) => {
                      const pts = getPts(c);
                      const maxPts = getPts([...clients].sort((a, b) => getPts(b) - getPts(a))[0] ?? clients[0]);
                      const pct = maxPts > 0 ? (pts / maxPts) * 100 : 0;
                      return (
                        <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                          <span style={{ color: i < 3 ? C.rose : "#444", fontWeight: 900, fontSize: 11, width: 18, textAlign: "right", flexShrink: 0 }}>{i + 1}</span>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                              <span style={{ color: C.blanc, fontSize: 12, fontWeight: 600 }}>{c.nomPrenom}</span>
                              <span style={{ color: C.rose, fontSize: 11, fontWeight: 700 }}>{pts} pts</span>
                            </div>
                            <div style={{ background: C.grisMid, borderRadius: 2, height: 3, overflow: "hidden" }}>
                              <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, delay: i * 0.05 }} style={{ height: "100%", background: `linear-gradient(90deg, ${C.bordeaux}, ${C.rose})` }} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              <div className="max-md:grid md:hidden" style={{ gridTemplateColumns: "1fr", gap: 24 }}>
                <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "24px" }}>
                  <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 16px" }}>
                    Dernières commandes
                  </p>
                  {commandes.slice(0, 6).map((c) => {
                    const s = STATUT_OPTIONS.find((s) => s.value === c.statut);
                    return (
                      <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                        <div>
                          <p style={{ color: C.blanc, fontSize: 13, fontWeight: 700, margin: "0 0 2px" }}>{c.clientNom} <span style={{ color: C.gris, fontWeight: 400 }}>#{c.id}</span></p>
                          <p style={{ color: "#444", fontSize: 11, margin: 0 }}>{formatDate(c.createdAt)}</p>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <p style={{ color: C.rose, fontWeight: 900, fontSize: 14, margin: "0 0 2px" }}>{c.total}</p>
                          <span style={{ background: `${s?.color ?? C.gris}20`, color: s?.color ?? C.gris, fontSize: 9, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", padding: "2px 8px" }}>
                            {s?.label ?? c.statut}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  <button onClick={() => setActiveTab("commandes")} style={{ marginTop: 14, background: "none", border: "none", color: C.rose, fontSize: 11, cursor: "pointer", fontFamily: "inherit", letterSpacing: "0.1em", textTransform: "uppercase", padding: 0, fontWeight: 700 }}>
                    Voir tout →
                  </button>
                </div>

                <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "24px" }}>
                  <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 16px" }}>
                    Top fidélité
                  </p>
                  {[...clients]
                    .sort((a, b) => getPts(b) - getPts(a))
                    .slice(0, 8)
                    .map((c, i) => {
                      const pts = getPts(c);
                      const maxPts = getPts([...clients].sort((a, b) => getPts(b) - getPts(a))[0] ?? clients[0]);
                      const pct = maxPts > 0 ? (pts / maxPts) * 100 : 0;
                      return (
                        <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                          <span style={{ color: i < 3 ? C.rose : "#444", fontWeight: 900, fontSize: 11, width: 18, textAlign: "right", flexShrink: 0 }}>{i + 1}</span>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                              <span style={{ color: C.blanc, fontSize: 12, fontWeight: 600 }}>{c.nomPrenom}</span>
                              <span style={{ color: C.rose, fontSize: 11, fontWeight: 700 }}>{pts} pts</span>
                            </div>
                            <div style={{ background: C.grisMid, borderRadius: 2, height: 3, overflow: "hidden" }}>
                              <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, delay: i * 0.05 }} style={{ height: "100%", background: `linear-gradient(90deg, ${C.bordeaux}, ${C.rose})` }} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </motion.div>
    </>
  );
}