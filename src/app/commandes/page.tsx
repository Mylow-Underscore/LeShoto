"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { COLORS } from "@/constants";
import Link from "next/link";
import { Dashboard } from "@/components/admin/dashboard";
import { Commande } from "@/components/admin/commande";
import { CommandesEnLigne } from "@/components/admin/commande en ligne";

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

const STATUT_LABELS: Record<string, { label: string; color: string }> = {
  en_attente: { label: "En attente", color: C.warning },
  confirmee: { label: "Confirmée", color: C.rose },
  en_preparation: { label: "En préparation", color: "#5B8EFF" },
  prete: { label: "Prête à retirer", color: C.success },
  recuperee: { label: "Récupérée ✓", color: "#4FD080" },
  annulee: { label: "Annulée", color: C.error },
};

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
  lignes: string[];
}

type Tab = "dashboard" | "clients" | "commandes en ligne" | "commandes" | "points";

function Badge({ statut }: { statut: string }) {
  const s = STATUT_LABELS[statut] ?? { label: statut, color: C.gris };
  return (
    <span style={{ background: `${s.color}18`, border: `1px solid ${s.color}50`, color: s.color, fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", padding: "3px 10px", whiteSpace: "nowrap" }}>
      {s.label}
    </span>
  );
}

export default function CommandPage() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [clients, setClients] = useState<Client[]>([]);
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ nom: "", prenom: "", tel: "", email: "", codeclient: "", points: "", details: "" });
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
      const [cr] = await Promise.all([
        fetch("/api/commandes/admin"),
      ]);
      if (cr.ok) { const d = await cr.json(); setCommandes(d.commandes ?? []); }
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
      const r = await fetch("/api/clients/commande", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const d = await r.json();
      if (!r.ok) { setFormError(d.error ?? "Erreur"); setCreating(false); return; }
      setNewCode(d.code);
      setForm({ nom: "", prenom: "", tel: "", email: "", codeclient: "", points: "", details: "" });
      fetchData();
    } catch { setFormError("Erreur serveur."); }
    finally { setCreating(false); }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString("fr-FR");

  return (
    <div style={{ minHeight: "100vh", background: C.black, fontFamily: "'Helvetica Neue', Arial, sans-serif", color: C.blanc }}>
      <nav style={{ position: "sticky", top: 0, zIndex: 100, background: "rgba(0,0,0,0.92)", backdropFilter: "blur(12px)", borderBottom: `1px solid ${C.border}`, padding: "0 32px", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Link href="/" style={{ textDecoration: "none", fontWeight: 900, fontSize: 18, color: C.blanc, letterSpacing: "0.05em" }}>
          LE SHOTO<span style={{ color: C.rose }}>.</span>
        </Link>
        <div className="max-md:hidden md:flex cursor-pointer p-2 gap-6 items-center">
          {TABS.map((tab) => (
            <a key={tab.key} href={`/api/commandes/${tab.key}`} style={{
              color: C.muted, textDecoration: 'none', fontSize: 13, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600,
            }}>
              {tab.label}
            </a>
          ))}
        </div>
      </nav>

      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "48px 32px" }}>

        <div className="max-md:hidden md:flex relative" style={{ gap: 0, marginBottom: 0, borderBottom: `1px solid ${C.border}` }}>
          {TABS.map((tab) => (
            <button key={tab.key} onClick={() => { setActiveTab(tab.key); setSearch(""); setNewCode(null); setPointsResult(null); setStatutFilter("tous"); }} style={{ background: "none", border: "none", borderBottom: `2px solid ${activeTab === tab.key ? C.rose : "transparent"}`, color: activeTab === tab.key ? C.rose : C.gris, padding: "12px 24px", fontSize: 12, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", cursor: "pointer", fontFamily: "inherit", marginBottom: -1, transition: "color 0.2s" }}>
              {tab.label}
            </button>
          ))}
        </div>

        <div className="max-md:flex md:hidden" style={{ flexDirection: "column", gap: 12, marginBottom: 8, borderBottom: `1px solid ${C.border}`, backgroundColor: COLORS.deepInk, padding: 12, borderRadius: 6 }}>
          {TABS.map((tab) => (
            <button key={tab.key} onClick={() => { setActiveTab(tab.key); setSearch(""); setNewCode(null); setPointsResult(null); setStatutFilter("tous"); }} style={{ background: "none", border: "none", borderBottom: `2px solid ${activeTab === tab.key ? C.rose : "transparent"}`, color: activeTab === tab.key ? C.rose : C.gris, padding: "12px 24px", fontSize: 12, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", cursor: "pointer", fontFamily: "inherit", marginBottom: -1, transition: "color 0.2s" }}>
              {tab.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">

          {activeTab === "dashboard" && (
            <Dashboard />
          )}

          {activeTab === "clients" && (
            <Clients />
          )}

          {activeTab === "commandes en ligne" && (
            <CommandesEnLigne />
          )}

          {activeTab === "commandes" && (
            <Commande />
          )}

          {activeTab === "points" && (
            <Points />
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
