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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="m-[0_0_6px] text-[14px] uppercase tracking-[.2em] text-[#FF66C4]">Commandes sur place</h2>
          <p className="m-0 text-[13px] text-[#BFBFBF]">Création et suivi des ventes enregistrées directement au comptoir.</p>
        </div>
        <button type="button" aria-expanded={showForm} aria-controls="new-onsite-order" onClick={() => setShowForm((current) => !current)} className="cursor-pointer border-none bg-[#80004E] px-[18px] py-3 font-extrabold uppercase tracking-[.1em] text-[#FFFFFF]">
          {showForm ? "Masquer le formulaire" : "+ Nouvelle commande"}
        </button>
      </div>

      {showForm ? <div id="new-onsite-order" className="mb-8"><Commande /></div> : null}

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Commandes sur la période" value={periodOrders.length} color={C.rose} />
        <StatCard label="CA récupéré" value={formatPrice(recoveredCents)} color={C.success} sub="Sur la période sélectionnée" />
        <StatCard label="Points crédités" value={`${creditedPoints} pts`} color={C.warning} sub="Commandes récupérées" />
      </div>

      <section aria-label="Historique des commandes sur place">
        <div className="mb-[18px] flex flex-wrap gap-2.5">
          <div>
            <label htmlFor="onsite-history-search" className="sr-only">Rechercher dans les commandes sur place</label>
            <input id="onsite-history-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Client, code ou #ID" className="border border-[#222222] bg-[#111111] p-2.5 text-[#FFFFFF]" />
          </div>
          <div>
            <label htmlFor="onsite-period" className="sr-only">Période</label>
            <select id="onsite-period" value={period} onChange={(event) => setPeriod(event.target.value as Period)} className="border border-[#222222] bg-[#111111] p-2.5 text-[#FFFFFF]">
              <option value="mois">Mois en cours</option>
              <option value="30jours">30 derniers jours</option>
              <option value="toutes">Toutes les commandes</option>
            </select>
          </div>
          <div>
            <label htmlFor="onsite-status-filter" className="sr-only">Statut</label>
            <select id="onsite-status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "tous" | OrderStatus)} className="border border-[#222222] bg-[#111111] p-2.5 text-[#FFFFFF]">
              <option value="tous">Tous les statuts</option>
              {ORDER_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        </div>

        <div aria-live="polite">
          {statusError ? <p role="alert" className="text-[#FF4444]">{statusError}</p> : null}
          {message ? <p className="text-[#4FD080]">{message}</p> : null}
        </div>

        <div className="grid gap-3">
          {filteredOrders.length === 0 ? <p className="bg-[#111111] p-6 text-[#BFBFBF]">Aucune commande sur place ne correspond à ces filtres.</p> : null}
          {filteredOrders.map((commande) => (
            <article key={commande.id} className="border border-[#222222] bg-[#111111] p-[18px]">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_auto] md:items-start">
                <div>
                  <h3 className="m-[0_0_5px] text-[16px]">#{commande.id} · {commande.clientNom}</h3>
                  <p className="m-[0_0_4px] text-[12px] text-[#BFBFBF]">{commande.clientCode} · {formatDateTime(commande.createdAt)}</p>
                  <p className="m-0 text-[12px] text-[#BFBFBF]">{ORDER_STATUS_LABELS[commande.statut]}{commande.statut === "recuperee" ? ` · +${pointsFromCents(commande.total)} pts` : ""}</p>
                </div>
                <strong className="text-[19px] text-[#FF66C4]">{formatPrice(commande.total)}</strong>
                <div>
                  <label htmlFor={`onsite-status-${commande.id}`} className="sr-only">Statut de la commande {commande.id}</label>
                  <select id={`onsite-status-${commande.id}`} value={commande.statut} disabled={updatingId !== null} onChange={(event) => updateStatus(commande, event.target.value as OrderStatus)} className="border border-[#222222] bg-[#1A1A1A] p-2.5 text-[#FFFFFF]">
                    {ORDER_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </div>
              </div>
              {commande.noteGlobale ? <p className="mb-0 border-t border-[#222222] pt-3 text-[13px] leading-[1.55] text-[#BFBFBF]">{commande.noteGlobale}</p> : null}
            </article>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
