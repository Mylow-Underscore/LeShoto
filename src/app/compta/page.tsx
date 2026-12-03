"use client";

import { useState } from "react";
import Link from "next/link";
import { ComptaDataProvider, useComptaData } from "@/components/compta/ComptaDataProvider";
import { C } from "@/components/admin/ui";
import { Clients } from "@/components/compta/client";
import { Dashboard } from "@/components/compta/dashboard";

function ComptaContent() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "clients">("dashboard");
  const { clients, refresh } = useComptaData();

  return (
    <div style={{ minHeight: "100vh", background: C.black, color: C.blanc, fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
      <nav aria-label="Navigation comptabilité" style={{ borderBottom: `1px solid ${C.border}`, padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Link href="/" style={{ color: C.blanc, textDecoration: "none", fontWeight: 900, fontSize: 18 }}>LE SHOTO<span style={{ color: C.rose }}>.</span></Link>
        <div style={{ display: "flex", gap: 16 }}>
          <Link href="/compte" style={{ color: C.gris, fontSize: 12 }}>Mon compte</Link>
          <button type="button" onClick={() => refresh()} aria-label="Recharger les clients" style={{ background: C.grisDark, border: `1px solid ${C.border}`, color: C.blanc, padding: "8px 12px", cursor: "pointer" }}>↻</button>
        </div>
      </nav>
      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 20px" }}>
        <div role="tablist" aria-label="Sections comptabilité" style={{ display: "flex", gap: 8, borderBottom: `1px solid ${C.border}`, marginBottom: 20 }}>
          {(["dashboard", "clients"] as const).map((tab) => (
            <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} onClick={() => setActiveTab(tab)} style={{ background: "none", border: "none", borderBottom: `2px solid ${activeTab === tab ? C.rose : "transparent"}`, color: activeTab === tab ? C.rose : C.gris, padding: "12px 18px", cursor: "pointer", textTransform: "uppercase", fontWeight: 700 }}>
              {tab === "dashboard" ? "Dashboard" : `Clients (${clients.length})`}
            </button>
          ))}
        </div>
        {activeTab === "dashboard" ? <Dashboard /> : <Clients />}
      </main>
    </div>
  );
}

export default function ComptaPage() {
  return <ComptaDataProvider><ComptaContent /></ComptaDataProvider>;
}
