"use client";

import { motion } from "motion/react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import { C, DataState, StatCard } from "@/components/admin/ui";
import { useCommandeStatus } from "@/components/admin/useCommandeStatus";
import { ORDER_STATUS_LABELS, ORDER_STATUS_OPTIONS } from "@/constants/orders";
import { formatPrice } from "@/lib/catalog";
import { formatDateTime } from "@/lib/format";
import type { OrderStatus } from "@/types/api";

export const Dashboard = () => {
  const { clients, commandes, loading, error, refresh } = useAdminData();
  const { updatingId, message, error: statusError, updateStatus } = useCommandeStatus();

  if (loading || error) return <DataState loading={loading} error={error} onRetry={refresh} />;

  const totalCents = commandes
    .filter((commande) => commande.statut === "recuperee")
    .reduce((total, commande) => total + commande.total, 0);
  const recentOrders = commandes.slice(0, 6);
  const topClients = [...clients].sort((a, b) => b.pointsTotal - a.pointsTotal).slice(0, 8);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Clients" value={clients.length} color={C.rose} />
        <StatCard label="Commandes" value={commandes.length} color="#5B8EFF" />
        <StatCard label="En attente" value={commandes.filter((commande) => commande.statut === "en_attente").length} color={C.warning} />
        <StatCard label="CA validé" value={formatPrice(totalCents)} color={C.success} sub="Commandes récupérées" />
      </div>

      <section aria-labelledby="recent-orders-title" className="border border-[#222222] bg-[#111111] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="recent-orders-title" className="text-[12px] uppercase tracking-[.2em] text-[#FF66C4]">Dernières commandes</h2>
          <p className="text-[12px] text-[#BFBFBF]">{clients.reduce((total, client) => total + client.bonus, 0)} bon(s) actifs</p>
        </div>
        <div aria-live="polite">
          {statusError ? <p role="alert" className="text-[#FF4444]">{statusError}</p> : null}
          {message ? <p className="text-[#4FD080]">{message}</p> : null}
        </div>
        <div className="mt-4 grid gap-3">
          {recentOrders.length === 0 ? <p className="text-[#BFBFBF]">Aucune commande enregistrée.</p> : null}
          {recentOrders.map((commande) => (
            <article key={commande.id} className="grid grid-cols-1 gap-3 border border-[#222222] bg-[#1A1A1A] p-4 md:grid-cols-[1fr_auto_auto] md:items-center">
              <div>
                <h3 className="m-[0_0_4px] text-[15px]">#{commande.id} · {commande.clientNom}</h3>
                <p className="m-0 text-[12px] text-[#BFBFBF]">{formatDateTime(commande.createdAt)} · {ORDER_STATUS_LABELS[commande.statut]}</p>
              </div>
              <strong className="text-[#FF66C4]">{formatPrice(commande.total)}</strong>
              <div>
                <label htmlFor={`dashboard-status-${commande.id}`} className="sr-only">Statut de la commande {commande.id}</label>
                <select id={`dashboard-status-${commande.id}`} value={commande.statut} disabled={updatingId !== null} onChange={(event) => updateStatus(commande, event.target.value as OrderStatus)} className="border border-[#222222] bg-[#111111] p-[9px] text-[#FFFFFF]">
                  {ORDER_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="top-clients-title" className="mt-6 border border-[#222222] bg-[#111111] p-6">
        <h2 id="top-clients-title" className="mt-0 text-[12px] uppercase tracking-[.2em] text-[#FF66C4]">Top clients</h2>
        {topClients.length === 0 ? <p className="text-[#BFBFBF]">Aucun client.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse">
              <caption className="sr-only">Classement des huit clients avec le plus de points cumulés</caption>
              <thead>
                <tr className="border-b border-[#222222] text-left text-[11px] text-[#BFBFBF]">
                  <th scope="col" className="px-3 py-2.5">Rang</th>
                  <th scope="col" className="px-3 py-2.5">Client</th>
                  <th scope="col" className="px-3 py-2.5">Solde actuel</th>
                  <th scope="col" className="px-3 py-2.5">Points cumulés</th>
                  <th scope="col" className="px-3 py-2.5">Niveau</th>
                  <th scope="col" className="px-3 py-2.5">Achats</th>
                </tr>
              </thead>
              <tbody>
                {topClients.map((client, index) => (
                  <tr key={client.id} className="border-b border-[#222222] text-[13px]">
                    <td className={`p-3 font-black ${index < 3 ? "text-[#FF66C4]" : "text-[#BFBFBF]"}`}>{index + 1}</td>
                    <td className="p-3 font-bold">{client.nomPrenom}<small className="block font-normal text-[#BFBFBF]">{client.code}</small></td>
                    <td className="p-3">{client.points} pts</td>
                    <td className="p-3 font-bold text-[#FF66C4]">{client.pointsTotal} pts</td>
                    <td className="p-3">{client.level ?? client.niveau ?? 0}</td>
                    <td className="p-3">{client.achats}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </motion.div>
  );
}
