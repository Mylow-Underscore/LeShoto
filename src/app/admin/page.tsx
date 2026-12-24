"use client";

import { useState } from "react";
import Link from "next/link";
import { AdminDataProvider, useAdminData } from "@/components/admin/AdminDataProvider";
import { C } from "@/components/admin/ui";
import { Dashboard } from "@/components/admin/dashboard";
import { CommandesSurPlace } from "@/components/admin/CommandesSurPlace";
import { Points } from "@/components/admin/points";
import { Clients } from "@/components/admin/clients";
import { CommandesEnLigne } from "@/components/admin/commande en ligne";
import { Stock } from "@/components/admin/Stock";
import { CampagneEmail } from "@/components/admin/CampagneEmail";

type Tab = "dashboard" | "clients" | "en-ligne" | "sur-place" | "points" | "stock" | "email";

const TABS: { key: Tab; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "clients", label: "Clients" },
  { key: "en-ligne", label: "Commandes en ligne" },
  { key: "sur-place", label: "Commande sur place" },
  { key: "points", label: "Points fidélité" },
  { key: "stock", label: "Stock" },
  { key: "email", label: "Campagne email" },
];

function AdminContent() {
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const { clients, commandes, refresh } = useAdminData();
  const onlineCount = commandes.filter((commande) => commande.canal === "en_ligne").length;
  const onsiteCount = commandes.filter((commande) => commande.canal === "sur_place").length;

  return (
    <div style={{ minHeight: "100vh", background: C.black, color: C.blanc, fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
      <nav aria-label="Navigation administration" style={{ position: "sticky", top: 0, zIndex: 100, background: "rgba(0,0,0,.94)", borderBottom: `1px solid ${C.border}`, padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <Link href="/" style={{ color: C.blanc, textDecoration: "none", fontWeight: 900, fontSize: 18 }}>LE SHOTO<span style={{ color: C.rose }}>.</span></Link>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <Link href="/compte" style={{ color: C.gris, fontSize: 12, textDecoration: "none" }}>Mon compte</Link>
          <button type="button" onClick={() => refresh()} aria-label="Recharger les données" style={{ background: C.grisDark, border: `1px solid ${C.border}`, color: C.blanc, padding: "8px 12px", cursor: "pointer" }}>↻</button>
        </div>
      </nav>

      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 20px 60px" }}>
        <div role="tablist" aria-label="Sections administration" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap" style={{ marginBottom: 24, borderBottom: `1px solid ${C.border}`, paddingBottom: 12 }}>
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              id={`tab-${tab.key}`}
              aria-selected={activeTab === tab.key}
              aria-controls={`panel-${tab.key}`}
              onClick={() => setActiveTab(tab.key)}
              style={{ background: "none", border: "none", borderBottom: `2px solid ${activeTab === tab.key ? C.rose : "transparent"}`, color: activeTab === tab.key ? C.rose : C.gris, padding: "12px 16px", fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", cursor: "pointer", textAlign: "left" }}
            >
              {tab.label}{tab.key === "clients" ? ` (${clients.length})` : tab.key === "en-ligne" ? ` (${onlineCount})` : tab.key === "sur-place" ? ` (${onsiteCount})` : ""}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
          {activeTab === "dashboard" ? <Dashboard /> : null}
          {activeTab === "clients" ? <Clients /> : null}
          {activeTab === "en-ligne" ? <CommandesEnLigne /> : null}
          {activeTab === "sur-place" ? <CommandesSurPlace /> : null}
          {activeTab === "points" ? <Points /> : null}
          {activeTab === "stock" ? <Stock /> : null}
          {activeTab === "email" ? <CampagneEmail /> : null}
        </div>
      </main>
    </div>
  );
}

export default function AdminPage() {
  return <AdminDataProvider><AdminContent /></AdminDataProvider>;
}
