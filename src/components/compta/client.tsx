"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { COLORS, POINTS_BON } from "@/constants";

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
  pointsTotal: number | null;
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

export const Clients = () => {
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<Client[]>([]);
  const [commandes, setCommandes] = useState<Commande[]>([]);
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
  const router = useRouter();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [cr] = await Promise.all([
        fetch("/api/clients"),
      ]);
      if (cr.ok) { const d = await cr.json(); setClients(d.clients ?? []); }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => {
      if (!r.ok) { router.replace("/login"); return; }
      const d = await r.json();
      if (!d.isCompta) { router.replace("/compte"); return; }
      fetchData();
    }).catch(() => router.replace("/login"));
  }, [router, fetchData]);


  const formatDate = (d: string) => new Date(d).toLocaleDateString("fr-FR");
  const formatDateFull = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const getPts = (c: Client) => c.points || 0;
  const getClient = (id: number) => clients.find((c) => c.id === id);
  const totalPts = clients.reduce((a, c) => a + getPts(c), 0);
  const totalCA = commandes.filter((c) => c.statut === "recuperee").reduce((a, c) => a + parseFloat(c.total.replace(",", ".").replace("€", "").trim()), 0);
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [searchResultsQuery, setSearchResultsQuery] = useState("");
  const [clientSearchLoading, setClientSearchLoading] = useState(false);
  const [clientSearchError, setClientSearchError] = useState("");

  useEffect(() => {
    const query = clientSearch.trim();
    if (query.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setClientSearchLoading(true);
      setClientSearchError("");

      try {
        const response = await fetch(`/api/clients/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        const data = await response.json();

        if (!response.ok) {
          setFilteredClients([]);
          setSearchResultsQuery(query);
          setClientSearchError(data.error ?? "Recherche indisponible.");
          return;
        }

        setFilteredClients(data.clients ?? []);
        setSearchResultsQuery(query);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setFilteredClients([]);
          setSearchResultsQuery(query);
          setClientSearchError("Recherche indisponible.");
        }
      } finally {
        if (!controller.signal.aborted) setClientSearchLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [clientSearch]);

  const normalizedClientSearch = clientSearch.trim();
  const displayedClients = !normalizedClientSearch
    ? clients
    : normalizedClientSearch.length < 2 || searchResultsQuery !== normalizedClientSearch
      ? []
      : filteredClients;
  const searchMessage = normalizedClientSearch.length === 1
    ? "Saisissez au moins 2 caractères."
    : searchResultsQuery === normalizedClientSearch ? clientSearchError : "";

  return (
    <>
        <motion.div key="clients" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} style={{ paddingTop: 32 }}>
              <div className="max-md:hidden md:grid relative" style={{ gridTemplateColumns: "1fr", gap: 28, marginBottom: 36 }}>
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

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
                <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: 0 }}>
                  Liste clients ({displayedClients.length})
                </p>
                          <input 
                            type="text"
                            placeholder="Rechercher par code ou nom..."
                            value={clientSearch}
                            onChange={(e) => setClientSearch(e.target.value)}
                            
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
                {((normalizedClientSearch.length >= 1 && clientSearchLoading) || searchMessage) && (
                  <p style={{ color: searchMessage ? C.error : C.gris, fontSize: 11, margin: "6px 0 0", width: "100%" }}>
                    {searchMessage || "Recherche en cours…"}
                  </p>
                )}
              </div>

              <div style={{ border: `1px solid ${C.border}` }}>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr", padding: "10px 18px", background: C.grisMid }}>
                  {["Nom", "Points Actuels", "Points Cumulés", "Téléphone", "Code", "Depuis"].map((h) => (
                    <span key={h} style={{ fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: C.gris, fontWeight: 700 }}>{h}</span>
                  ))}
                </div>
                {displayedClients.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "40px 0", color: C.gris, fontSize: 13 }}>Aucun client trouvé.</div>
                ) : displayedClients.map((c, i) => {
                  return (
                    <motion.div key={c.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr 1fr", padding: "12px 18px", borderTop: `1px solid ${C.border}`, alignItems: "center", cursor: "default" }} onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = C.grisDark; }} onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}>
                      <div>
                        <p style={{ fontWeight: 700, fontSize: 13, margin: "0 0 2px" }}>{c.nomPrenom}</p>
                        <p style={{ color: "#444", fontSize: 11, margin: 0 }}>{c.email || "Non renseigné"}</p>
                      </div>
                      <span style={{ color: COLORS.white, fontWeight: 700, fontSize: 12 }}>{c.points}</span>
                      <span style={{ color: COLORS.white, fontWeight: 700, fontSize: 12 }}>{c.pointsTotal}</span>
                      <span style={{ color: COLORS.white, fontWeight: 700, fontSize: 12 }}>{c.tel || "Non renseigné"}</span>
                      <span style={{ color: COLORS.gold, fontWeight: 700, fontSize: 12 }}>{c.code}</span>
                      <span style={{ color: COLORS.accent, fontSize: 11 }}>{formatDate(c.createdAt)}</span>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
    </>
  );
}
