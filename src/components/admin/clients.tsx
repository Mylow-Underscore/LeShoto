"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { COLORS, POINTS_BON } from "@/constants";
import { X, FileText } from "lucide-react";
import { Typography } from "../ui/Typography";
import { refresh } from "next/cache";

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

interface Client {
  id: number;
  code: string;
  nomPrenom: string;
  points: number | null;
  bonus: string | null;
  level: number | null;
  pointsTotal: number | null;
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

export const Clients = () => {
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

  const handleDelete = async (id: number) => {
    try {
      const r = await fetch(`/api/clients/delete`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await r.json();

      if (r.ok) {
        setPointsError(data.deleted ? "Client supprimé." : "Erreur serveur.");
        setPointsLoading(false);
        return data.deleted === true;
      } else {
        setPointsError(data.error ?? "Erreur serveur.");
        setPointsLoading(false);
        return false;
      }
    } catch (err) {
      console.error("[POINTS] Erreur lors de la suppression:", err);
      setPointsError("Erreur serveur.");
      setPointsLoading(false);
      return false;
    }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString("fr-FR");
  const formatDateFull = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const getPts = (c: Client) => c.points || 0;
  const getClient = (id: number) => clients.find((c) => c.id === id);
  const getLevel = (c: Client) => c.level ?? 0;
  const clientCommandeSelectionne = clients.find((c) => c.id === Number(pointsForm.clientId));
  const bonsDisponibles = Math.max(0, Math.floor(getPts(clientCommandeSelectionne ?? { points: 0 } as Client) / POINTS_BON));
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

  const [isDeleteMenuOpen, setIsDeleteMenuOpen] = useState(false);
  const [isModifMenuOpen, setIsModifMenuOpen] = useState(false);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [clientToModify, setClientToModify] = useState<Client | null>(null);
  const [modifForm, setModifForm] = useState({ nomPrenom: "", tel: "", email: "" });
  const [modifError, setModifError] = useState("");
  const [modifLoading, setModifLoading] = useState(false);

  const openDeleteMenu = (client: Client) => {
    setClientToDelete(client);
    setIsDeleteMenuOpen(true);
  };
  const openModifMenu = (client: Client) => {
    setClientToModify(client);
    setModifForm({ nomPrenom: "", tel: "", email: "" });
    setModifError("");
    setIsModifMenuOpen(true);
  };

  const handleModify = async () => {
    if (!clientToModify) return;

    setModifLoading(true);
    setModifError("");
    try {
      const r = await fetch("/api/clients/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: clientToModify.id,
          nomPrenom: modifForm.nomPrenom.trim() || clientToModify.nomPrenom,
          tel: modifForm.tel.trim() || clientToModify.tel,
          email: modifForm.email.trim() || clientToModify.email,
        }),
      });
      const data = await r.json();
      if (!r.ok) {
        setModifError(data.error ?? "Erreur serveur.");
        return;
      }

      setIsModifMenuOpen(false);
      setClientToModify(null);
      fetchData();
    } catch {
      setModifError("Erreur serveur.");
    } finally {
      setModifLoading(false);
    }
  };
  return (
    <>
        <motion.div key="clients" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} style={{ paddingTop: 32 }}>
              <div className="max-md:hidden md:grid relative" style={{ gridTemplateColumns: "1fr 1fr", gap: 28, marginBottom: 36 }}>
                <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "28px" }}>
                  <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 20px" }}>Créer un client</p>
                  <AnimatePresence>
                    {newCode && (
                      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ background: `${C.success}15`, border: `1px solid ${C.success}40`, padding: "12px 16px", marginBottom: 16 }}>
                        <p style={{ color: C.success, fontSize: 13, fontWeight: 700, margin: "0 0 2px" }}>✓ Client créé</p>
                        <p style={{ color: C.gris, fontSize: 12, margin: 0 }}>Code client : <strong style={{ color: C.blanc, letterSpacing: "0.15em", fontSize: 16 }}>{newCode}</strong></p>
                      </motion.div>
                    )}
                    {formError && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ background: `${C.error}15`, border: `1px solid ${C.error}40`, padding: "10px 14px", marginBottom: 12 }}>
                        <p style={{ color: C.error, fontSize: 12, margin: 0 }}>{formError}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                    {[{ key: "nom", label: "Nom *", ph: "Wailly" }, { key: "prenom", label: "Prénom *", ph: "Mylowann" }].map((f) => (
                      <div key={f.key}>
                        <label style={{ fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: C.gris, display: "block", marginBottom: 5 }}>{f.label}</label>
                        <input type="text" value={form[f.key as keyof typeof form]} onChange={(e) => { setForm((p) => ({ ...p, [f.key]: e.target.value })); setFormError(""); setNewCode(null); }} placeholder={f.ph} style={{ width: "100%", background: C.grisMid, border: `1px solid ${C.border}`, color: C.blanc, padding: "9px 11px", fontSize: 13, fontFamily: "inherit", outline: "none", boxSizing: "border-box" }} onFocus={(e) => { e.currentTarget.style.borderColor = C.rose; }} onBlur={(e) => { e.currentTarget.style.borderColor = C.border; }} />
                      </div>
                    ))}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
                    {[{ key: "tel", label: "Téléphone", ph: "06 XX XX XX XX" }, { key: "email", label: "Email", ph: "client@mail.com" }].map((f) => (
                      <div key={f.key}>
                        <label style={{ fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: C.gris, display: "block", marginBottom: 5 }}>{f.label}</label>
                        <input type="text" value={form[f.key as keyof typeof form]} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} placeholder={f.ph} style={{ width: "100%", background: C.grisMid, border: `1px solid ${C.border}`, color: C.blanc, padding: "9px 11px", fontSize: 13, fontFamily: "inherit", outline: "none", boxSizing: "border-box" }} onFocus={(e) => { e.currentTarget.style.borderColor = C.rose; }} onBlur={(e) => { e.currentTarget.style.borderColor = C.border; }} />
                      </div>
                    ))}
                  </div>
                  <div style={{ background: C.grisMid, padding: "9px 13px", marginBottom: 14 }}>
                    <p style={{ color: C.gris, fontSize: 11, margin: 0 }}>Code auto : <strong style={{ color: C.blanc }}>initiale nom + initiale prénom + dizaine</strong> · Ex: <span style={{ color: C.rose }}>WM100</span></p>
                  </div>
                  <motion.button onClick={handleCreate} disabled={creating} whileTap={!creating ? { scale: 0.97 } : {}} style={{ width: "100%", background: creating ? C.grisMid : C.bordeaux, color: creating ? "#555" : C.blanc, border: "none", padding: "13px", fontSize: 12, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase", cursor: creating ? "not-allowed" : "pointer", fontFamily: "inherit", transition: "background 0.2s" }}>
                    {creating ? "Création…" : "Créer le client →"}
                  </motion.button>
                </div>

                <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "28px" }}>
                  <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 20px" }}>Statistiques clients</p>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    {[
                      { label: "Total clients", value: clients.length, color: C.rose },
                      { label: "Avec email", value: clients.filter((c) => c.email).length, color: C.gris },
                      { label: "Avec téléphone", value: clients.filter((c) => c.tel).length, color: C.gris },
                      { label: "Bons disponibles", value: clients.reduce((a, c) => a + Math.floor(getPts(c) / POINTS_BON), 0), color: C.warning },
                    ].map((s) => (
                      <div key={s.label} style={{ background: C.grisMid, padding: "14px 16px", border: `1px solid ${C.border}` }}>
                        <p style={{ color: C.gris, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.2em", margin: "0 0 4px" }}>{s.label}</p>
                        <p style={{ color: s.color, fontWeight: 900, fontSize: 24, margin: 0 }}>{s.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>


              <div className="max-md:grid md:hidden" style={{ gridTemplateColumns: "1fr", gap: 28, marginBottom: 36 }}>
                <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "28px" }}>
                  <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 20px" }}>Créer un client</p>
                  <AnimatePresence>
                    {newCode && (
                      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ background: `${C.success}15`, border: `1px solid ${C.success}40`, padding: "12px 16px", marginBottom: 16 }}>
                        <p style={{ color: C.success, fontSize: 13, fontWeight: 700, margin: "0 0 2px" }}>✓ Client créé</p>
                        <p style={{ color: C.gris, fontSize: 12, margin: 0 }}>Code client : <strong style={{ color: C.blanc, letterSpacing: "0.15em", fontSize: 16 }}>{newCode}</strong></p>
                      </motion.div>
                    )}
                    {formError && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ background: `${C.error}15`, border: `1px solid ${C.error}40`, padding: "10px 14px", marginBottom: 12 }}>
                        <p style={{ color: C.error, fontSize: 12, margin: 0 }}>{formError}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                    {[{ key: "nom", label: "Nom *", ph: "Wailly" }, { key: "prenom", label: "Prénom *", ph: "Mylowann" }].map((f) => (
                      <div key={f.key}>
                        <label style={{ fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: C.gris, display: "block", marginBottom: 5 }}>{f.label}</label>
                        <input type="text" value={form[f.key as keyof typeof form]} onChange={(e) => { setForm((p) => ({ ...p, [f.key]: e.target.value })); setFormError(""); setNewCode(null); }} placeholder={f.ph} style={{ width: "100%", background: C.grisMid, border: `1px solid ${C.border}`, color: C.blanc, padding: "9px 11px", fontSize: 13, fontFamily: "inherit", outline: "none", boxSizing: "border-box" }} onFocus={(e) => { e.currentTarget.style.borderColor = C.rose; }} onBlur={(e) => { e.currentTarget.style.borderColor = C.border; }} />
                      </div>
                    ))}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
                    {[{ key: "tel", label: "Téléphone", ph: "06 XX XX XX XX" }, { key: "email", label: "Email", ph: "client@mail.com" }].map((f) => (
                      <div key={f.key}>
                        <label style={{ fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: C.gris, display: "block", marginBottom: 5 }}>{f.label}</label>
                        <input type="text" value={form[f.key as keyof typeof form]} onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))} placeholder={f.ph} style={{ width: "100%", background: C.grisMid, border: `1px solid ${C.border}`, color: C.blanc, padding: "9px 11px", fontSize: 13, fontFamily: "inherit", outline: "none", boxSizing: "border-box" }} onFocus={(e) => { e.currentTarget.style.borderColor = C.rose; }} onBlur={(e) => { e.currentTarget.style.borderColor = C.border; }} />
                      </div>
                    ))}
                  </div>
                  <div style={{ background: C.grisMid, padding: "9px 13px", marginBottom: 14 }}>
                    <p style={{ color: C.gris, fontSize: 11, margin: 0 }}>Code auto : <strong style={{ color: C.blanc }}>initiale nom + initiale prénom + dizaine</strong> · Ex: <span style={{ color: C.rose }}>WM100</span></p>
                  </div>
                  <motion.button onClick={handleCreate} disabled={creating} whileTap={!creating ? { scale: 0.97 } : {}} style={{ width: "100%", background: creating ? C.grisMid : C.bordeaux, color: creating ? "#555" : C.blanc, border: "none", padding: "13px", fontSize: 12, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase", cursor: creating ? "not-allowed" : "pointer", fontFamily: "inherit", transition: "background 0.2s" }}>
                    {creating ? "Création…" : "Créer le client →"}
                  </motion.button>
                </div>

                <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "28px" }}>
                  <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 20px" }}>Statistiques clients</p>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    {[
                      { label: "Total clients", value: clients.length, color: C.rose },
                      { label: "Avec email", value: clients.filter((c) => c.email).length, color: C.gris },
                      { label: "Avec téléphone", value: clients.filter((c) => c.tel).length, color: C.gris },
                      { label: "Bons disponibles", value: clients.reduce((a, c) => a + Math.floor(getPts(c) / POINTS_BON), 0), color: C.warning },
                    ].map((s) => (
                      <div key={s.label} style={{ background: C.grisMid, padding: "14px 16px", border: `1px solid ${C.border}` }}>
                        <p style={{ color: C.gris, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.2em", margin: "0 0 4px" }}>{s.label}</p>
                        <p style={{ color: s.color, fontWeight: 900, fontSize: 24, margin: 0 }}>{s.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {[{ key: "codeclient", label: "codeclient"}].map((f) => (
                      <div key={f.key} className="space-y-6">
                        <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: 0 }}>
                          Liste clients ({clients.length})
                        </p>
                        
                        <div className="space-y-6">
                          <input 
                            type="text"
                            placeholder="Rechercher par code ou nom..."
                            value={clientSearch}
                            onChange={(e) => { setClientSearch(e.target.value); setPointsForm((p) => ({ ...p, clientId: "" })); setFormError(""); setNewCode(null);}}
                            onFocus={(e) => {
                              if (selectedClientId !== null && e.currentTarget.style.borderColor === C.border) {
                                e.currentTarget.style.borderColor = C.rose;
                              }
                            }}
                            onBlur={(e) => {
                              if (selectedClientId !== null) return;
                              e.currentTarget.style.borderColor = C.border;
                            }}
                            style={{
                              width: '100%',
                              background: C.grisMid,
                              border: `2px solid ${C.border}`, 
                              borderRadius: '8px', 
                              color: C.blanc,
                              padding: '14px',
                              fontSize: '1rem',
                              fontFamily: '"Inter", sans-serif',
                              transition: 'border-color 0.3s, background-color 0.3s'
                            }}
                          />
                          {clientSearch && filteredClients.length > 0 && (
                            <div>
                              {filteredClients.slice(0, 10).map((c, i) => (
                                <motion.div key={c.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr", padding: "12px 18px", borderTop: `1px solid ${C.border}`, alignItems: "center", cursor: "default" }} onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = C.grisDark; }} onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}>
                                  <div>
                                    <p style={{ fontWeight: 700, fontSize: 13, margin: "0 0 2px" }}>{c.nomPrenom}</p>
                                    {c.email && <p style={{ color: "#444", fontSize: 11, margin: 0 }}>{c.email}</p>}
                                  </div>

                                  <span style={{ color: COLORS.white, fontWeight: 700, fontSize: 12 }}>{c.tel || "Non renseigné"}</span>
                                  <span style={{ color: COLORS.gold, fontWeight: 700, fontSize: 12 }}>{c.code}</span>
                                  <span style={{ color: COLORS.accent, fontSize: 11 }}>{formatDate(c.createdAt)}</span>
                                  <div className="space-x-2">
                                    <button onClick={() => openDeleteMenu(c)} className="bg-red-500 p-0.5 border-2" aria-label={`Supprimer ${c.nomPrenom}`}><X /></button>
                                    <button onClick={() => openModifMenu(c)} className="bg-blue-500 p-0.5 border-2" aria-label={`Modifier ${c.nomPrenom}`}><FileText /></button>
                                  </div>

                                </motion.div>                                
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    <AnimatePresence>
                      {isDeleteMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, x: '100%' }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: '100%' }}
                          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                          className="fixed bg-black top-1/2 left-1/3 mx-auto z-50 p-16 border space-y-2"
                        >
                          <Typography variant="h4" color="primary">Es-tu sûr de vouloir supprimer {clientToDelete?.nomPrenom} ?</Typography>
                          <div className="space-x-3">
                            {clientToDelete && (
                              <button
                                onClick={async () => {
                                  const deleted = await handleDelete(clientToDelete.id);
                                  if (deleted) {
                                    setIsDeleteMenuOpen(false);
                                    setClientToDelete(null);
                                    fetchData();
                                  }
                                }}
                                className="p-2 bg-green-500 border-2 border-green-800"
                              >
                                <Typography variant="body-lg">Oui</Typography>
                              </button>
                            )}
                            <button
                              onClick={() => { setIsDeleteMenuOpen(false); setClientToDelete(null); }}
                              className="p-2 bg-red-500 border-2 border-red-800"
                            >
                              <Typography variant="body-lg">Non</Typography>
                            </button>
                          </div>
                          
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <AnimatePresence>
                      {isModifMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, x: '100%' }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: '100%' }}
                          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                          className="fixed bg-black top-1/4 left-1/3 mx-auto z-50 p-16 border space-y-2"
                        >
                          <Typography variant="h3" color="primary">Modifier le client</Typography>
                          {clientToModify && (
                            <div className="space-y-4">
                              <p style={{ color: C.gris, margin: 0 }}>Code client : <strong style={{ color: C.blanc }}>{clientToModify.code}</strong></p>
                              {([
                                { key: "nomPrenom", label: "Nom et prénom", placeholder: clientToModify.nomPrenom, type: "text" },
                                { key: "tel", label: "Téléphone", placeholder: clientToModify.tel ?? "Non renseigné", type: "tel" },
                                { key: "email", label: "Email", placeholder: clientToModify.email ?? "Non renseigné", type: "email" },
                              ] as const).map((field) => (
                                <label key={field.key} style={{ display: "block", color: C.gris, fontSize: 12 }}>
                                  {field.label}
                                  <input
                                    type={field.type}
                                    value={modifForm[field.key]}
                                    placeholder={field.placeholder}
                                    onChange={(e) => setModifForm((form) => ({ ...form, [field.key]: e.target.value }))}
                                    style={{ width: "100%", boxSizing: "border-box", marginTop: 6, padding: "10px 12px", background: C.grisMid, border: `1px solid ${C.border}`, color: C.blanc }}
                                  />
                                </label>
                              ))}
                              {modifError && <p style={{ color: C.error, margin: 0, fontSize: 12 }}>{modifError}</p>}
                              <div className="space-x-3">
                                <button onClick={handleModify} disabled={modifLoading} className="p-2 bg-blue-500 border-2 border-blue-800 disabled:opacity-50">
                                  <Typography variant="body-lg">{modifLoading ? "Enregistrement…" : "Enregistrer"}</Typography>
                                </button>
                                <button onClick={() => { setIsModifMenuOpen(false); setClientToModify(null); }} disabled={modifLoading} className="p-2 bg-red-500 border-2 border-red-800 disabled:opacity-50">
                                  <Typography variant="body-lg">Annuler</Typography>
                                </button>
                              </div>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
            </motion.div>
    </>
  );
}
