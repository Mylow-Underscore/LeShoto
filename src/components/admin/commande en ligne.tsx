"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import { DataState } from "@/components/admin/ui";
import { useCommandeStatus } from "@/components/admin/useCommandeStatus";
import { ORDER_STATUS_LABELS, ORDER_STATUS_OPTIONS } from "@/constants/orders";
import { formatPrice } from "@/lib/catalog";
import { formatDateTime } from "@/lib/format";
import { pointsFromCents } from "@/lib/loyalty";
import type { OrderStatus } from "@/types/api";

export const CommandesEnLigne = () => {
  const { commandes, loading, error, refresh } = useAdminData();
  const { updatingId, message, error: statusError, updateStatus } = useCommandeStatus();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"tous" | OrderStatus>("tous");

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return commandes.filter((commande) => {
      if (statusFilter !== "tous" && commande.statut !== statusFilter) return false;
      if (!query) return true;
      return commande.clientNom.toLowerCase().includes(query)
        || commande.clientCode.toLowerCase().includes(query)
        || String(commande.id).includes(query);
    });
  }, [commandes, search, statusFilter]);

  if (loading || error) return <DataState loading={loading} error={error} onRetry={refresh} />;

  const recoveredCents = commandes
    .filter((commande) => commande.statut === "recuperee")
    .reduce((total, commande) => total + commande.total, 0);

  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} aria-labelledby="online-orders-title">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="online-orders-title" className="m-[0_0_6px] text-[13px] uppercase tracking-[.2em] text-[#FF66C4]">Commandes en ligne</h2>
          <p className="m-0 text-[13px] text-[#BFBFBF]">{filteredOrders.length} affichée(s) · CA récupéré : {formatPrice(recoveredCents)}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <div>
            <label htmlFor="order-search" className="sr-only">Rechercher une commande</label>
            <input id="order-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom, code ou #ID" className="border border-[#222222] bg-[#111111] p-2.5 text-[#FFFFFF]" />
          </div>
          <div>
            <label htmlFor="order-status-filter" className="sr-only">Filtrer par statut</label>
            <select id="order-status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "tous" | OrderStatus)} className="border border-[#222222] bg-[#111111] p-2.5 text-[#FFFFFF]">
              <option value="tous">Tous les statuts</option>
              {ORDER_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div aria-live="polite">
        {statusError ? <p role="alert" className="text-[#FF4444]">{statusError}</p> : null}
        {message ? <p className="text-[#4FD080]">{message}</p> : null}
      </div>

      <div className="grid gap-3">
        {filteredOrders.length === 0 ? <p className="bg-[#111111] p-6 text-[#BFBFBF]">Aucune commande ne correspond aux filtres.</p> : null}
        {filteredOrders.map((commande) => (
          <article key={commande.id} className="border border-[#222222] bg-[#111111] p-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_auto] md:items-start">
              <div>
                <h3 className="m-[0_0_5px] text-[17px]">#{commande.id} · {commande.clientNom}</h3>
                <p className="m-[0_0_4px] text-[12px] text-[#BFBFBF]">{commande.clientCode} · {formatDateTime(commande.createdAt)}</p>
                <p className="m-0 text-[12px] text-[#BFBFBF]">{ORDER_STATUS_LABELS[commande.statut]}{commande.statut === "recuperee" ? ` · +${pointsFromCents(commande.total)} pts` : ""}</p>
              </div>
              <strong className="text-[20px] text-[#FF66C4]">{formatPrice(commande.total)}</strong>
              <div>
                <label htmlFor={`online-status-${commande.id}`} className="sr-only">Statut de la commande {commande.id}</label>
                <select id={`online-status-${commande.id}`} value={commande.statut} disabled={updatingId !== null} onChange={(event) => updateStatus(commande, event.target.value as OrderStatus)} className="border border-[#222222] bg-[#1A1A1A] p-2.5 text-[#FFFFFF]">
                  {ORDER_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
            </div>
            <details className="mt-4">
              <summary className="cursor-pointer text-[#BFBFBF]">Voir les détails ({commande.lignes.length} ligne(s))</summary>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-[13px]">
                  <thead><tr className="text-left text-[#BFBFBF]"><th scope="col">Produit</th><th scope="col">Quantité</th><th scope="col">Prix unitaire</th></tr></thead>
                  <tbody>
                    {commande.lignes.map((ligne, index) => (
                      <tr key={ligne.id ?? `${ligne.produit}-${index}`} className="border-t border-[#222222]">
                        <td className="p-[10px_10px_10px_0]">{ligne.produit}{ligne.modele ? ` (${ligne.modele})` : ""}{ligne.noteClient ? <small className="block text-[#BFBFBF]">{ligne.noteClient}</small> : null}</td>
                        <td>×{ligne.quantite}</td>
                        <td>{formatPrice(ligne.prix)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {commande.noteGlobale ? <p className="text-[12px] text-[#BFBFBF]">Note : {commande.noteGlobale}</p> : null}
            </details>
          </article>
        ))}
      </div>
    </motion.section>
  );
}
