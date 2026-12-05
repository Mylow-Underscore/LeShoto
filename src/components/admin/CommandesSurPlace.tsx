"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import { C, DataState, StatCard } from "@/components/admin/ui";
import { Commande } from "@/components/admin/commande";
import { useCommandeStatus } from "@/components/admin/useCommandeStatus";
import { ORDER_STATUS_LABELS, ORDER_STATUS_OPTIONS } from "@/constants/orders";
import { formatPrice } from "@/lib/catalog";
import { formatDateTime } from "@/lib/format";
import { pointsFromCents } from "@/lib/loyalty";
import { getCurrentMonthRange } from "@/lib/stats";
import type { OrderStatus } from "@/types/api";

type Period = "mois" | "30jours" | "toutes";

export function CommandesSurPlace() {
  const { commandes, loading, error, refresh } = useAdminData();
  const { updatingId, message, error: statusError, updateStatus } = useCommandeStatus();
  const [showForm, setShowForm] = useState(false);
  const [referenceTime, setReferenceTime] = useState(0);
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<Period>("mois");
  const [statusFilter, setStatusFilter] = useState<"tous" | OrderStatus>("tous");

  useEffect(() => {
    const timeout = window.setTimeout(() => setReferenceTime(Date.now()), 0);
    return () => window.clearTimeout(timeout);
  }, []);

  const onsiteOrders = useMemo(
    () => commandes.filter((commande) => commande.canal === "sur_place"),
    [commandes],
  );

  const periodOrders = useMemo(() => {
    const { start } = getCurrentMonthRange();
    const thirtyDaysAgo = referenceTime - 30 * 24 * 60 * 60 * 1000;

    return onsiteOrders.filter((commande) => {
      const timestamp = new Date(commande.createdAt).getTime();
      if (period === "mois") return timestamp >= start.getTime();
      if (period === "30jours" && referenceTime > 0) return timestamp >= thirtyDaysAgo;
      return true;
    });
  }, [onsiteOrders, period, referenceTime]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return periodOrders.filter((commande) => {
      if (statusFilter !== "tous" && commande.statut !== statusFilter) return false;
      if (!query) return true;
      return commande.clientNom.toLowerCase().includes(query)
        || commande.clientCode.toLowerCase().includes(query)
        || String(commande.id).includes(query);
    });
  }, [periodOrders, search, statusFilter]);

  if (loading || error) return <DataState loading={loading} error={error} onRetry={refresh} />;

  const recoveredCents = periodOrders
    .filter((commande) => commande.statut === "recuperee")
    .reduce((total, commande) => total + commande.total, 0);
  const creditedPoints = periodOrders
    .filter((commande) => commande.statut === "recuperee")
    .reduce((total, commande) => total + pointsFromCents(commande.total), 0);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
        <div>
          <h2 style={{ color: C.rose, fontSize: 14, textTransform: "uppercase", letterSpacing: ".2em", margin: "0 0 6px" }}>Commandes sur place</h2>
          <p style={{ color: C.gris, fontSize: 13, margin: 0 }}>Création et suivi des ventes enregistrées directement au comptoir.</p>
        </div>
        <button type="button" aria-expanded={showForm} aria-controls="new-onsite-order" onClick={() => setShowForm((current) => !current)} style={{ background: C.bordeaux, color: C.blanc, border: "none", padding: "12px 18px", fontWeight: 800, textTransform: "uppercase", letterSpacing: ".1em", cursor: "pointer" }}>
          {showForm ? "Masquer le formulaire" : "+ Nouvelle commande"}
        </button>
      </div>

      {showForm ? <div id="new-onsite-order" style={{ marginBottom: 32 }}><Commande /></div> : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" style={{ marginBottom: 24 }}>
        <StatCard label="Commandes sur la période" value={periodOrders.length} color={C.rose} />
        <StatCard label="CA récupéré" value={formatPrice(recoveredCents)} color={C.success} sub="Sur la période sélectionnée" />
        <StatCard label="Points crédités" value={`${creditedPoints} pts`} color={C.warning} sub="Commandes récupérées" />
      </div>

      <section aria-label="Historique des commandes sur place">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
          <div>
            <label htmlFor="onsite-history-search" className="sr-only">Rechercher dans les commandes sur place</label>
            <input id="onsite-history-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Client, code ou #ID" style={{ background: C.grisDark, color: C.blanc, border: `1px solid ${C.border}`, padding: 10 }} />
          </div>
          <div>
            <label htmlFor="onsite-period" className="sr-only">Période</label>
            <select id="onsite-period" value={period} onChange={(event) => setPeriod(event.target.value as Period)} style={{ background: C.grisDark, color: C.blanc, border: `1px solid ${C.border}`, padding: 10 }}>
              <option value="mois">Mois en cours</option>
              <option value="30jours">30 derniers jours</option>
              <option value="toutes">Toutes les commandes</option>
            </select>
          </div>
          <div>
            <label htmlFor="onsite-status-filter" className="sr-only">Statut</label>
            <select id="onsite-status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "tous" | OrderStatus)} style={{ background: C.grisDark, color: C.blanc, border: `1px solid ${C.border}`, padding: 10 }}>
              <option value="tous">Tous les statuts</option>
              {ORDER_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        </div>

        <div aria-live="polite">
          {statusError ? <p role="alert" style={{ color: C.error }}>{statusError}</p> : null}
          {message ? <p style={{ color: C.success }}>{message}</p> : null}
        </div>

        <div style={{ display: "grid", gap: 12 }}>
          {filteredOrders.length === 0 ? <p style={{ color: C.gris, background: C.grisDark, padding: 24 }}>Aucune commande sur place ne correspond à ces filtres.</p> : null}
          {filteredOrders.map((commande) => (
            <article key={commande.id} style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: 18 }}>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_auto] md:items-start">
                <div>
                  <h3 style={{ margin: "0 0 5px", fontSize: 16 }}>#{commande.id} · {commande.clientNom}</h3>
                  <p style={{ color: C.gris, fontSize: 12, margin: "0 0 4px" }}>{commande.clientCode} · {formatDateTime(commande.createdAt)}</p>
                  <p style={{ color: C.gris, fontSize: 12, margin: 0 }}>{ORDER_STATUS_LABELS[commande.statut]}{commande.statut === "recuperee" ? ` · +${pointsFromCents(commande.total)} pts` : ""}</p>
                </div>
                <strong style={{ color: C.rose, fontSize: 19 }}>{formatPrice(commande.total)}</strong>
                <div>
                  <label htmlFor={`onsite-status-${commande.id}`} className="sr-only">Statut de la commande {commande.id}</label>
                  <select id={`onsite-status-${commande.id}`} value={commande.statut} disabled={updatingId !== null} onChange={(event) => updateStatus(commande, event.target.value as OrderStatus)} style={{ background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, padding: 10 }}>
                    {ORDER_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </div>
              </div>
              {commande.noteGlobale ? <p style={{ color: C.gris, fontSize: 13, lineHeight: 1.55, borderTop: `1px solid ${C.border}`, paddingTop: 12, marginBottom: 0 }}>{commande.noteGlobale}</p> : null}
            </article>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
