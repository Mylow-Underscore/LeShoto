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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" style={{ marginBottom: 32 }}>
        <StatCard label="Clients" value={clients.length} color={C.rose} />
        <StatCard label="Commandes" value={commandes.length} color="#5B8EFF" />
        <StatCard label="En attente" value={commandes.filter((commande) => commande.statut === "en_attente").length} color={C.warning} />
        <StatCard label="CA validé" value={formatPrice(totalCents)} color={C.success} sub="Commandes récupérées" />
      </div>

      <section aria-labelledby="recent-orders-title" style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <h2 id="recent-orders-title" style={{ color: C.rose, fontSize: 12, textTransform: "uppercase", letterSpacing: ".2em" }}>Dernières commandes</h2>
          <p style={{ color: C.gris, fontSize: 12 }}>{clients.reduce((total, client) => total + client.bonus, 0)} bon(s) actifs</p>
        </div>
        <div aria-live="polite">
          {statusError ? <p role="alert" style={{ color: C.error }}>{statusError}</p> : null}
          {message ? <p style={{ color: C.success }}>{message}</p> : null}
        </div>
        <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
          {recentOrders.length === 0 ? <p style={{ color: C.gris }}>Aucune commande enregistrée.</p> : null}
          {recentOrders.map((commande) => (
            <article key={commande.id} className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_auto] md:items-center" style={{ background: C.grisMid, padding: 16, border: `1px solid ${C.border}` }}>
              <div>
                <h3 style={{ margin: "0 0 4px", fontSize: 15 }}>#{commande.id} · {commande.clientNom}</h3>
                <p style={{ color: C.gris, fontSize: 12, margin: 0 }}>{formatDateTime(commande.createdAt)} · {ORDER_STATUS_LABELS[commande.statut]}</p>
              </div>
              <strong style={{ color: C.rose }}>{formatPrice(commande.total)}</strong>
              <div>
                <label htmlFor={`dashboard-status-${commande.id}`} className="sr-only">Statut de la commande {commande.id}</label>
                <select id={`dashboard-status-${commande.id}`} value={commande.statut} disabled={updatingId !== null} onChange={(event) => updateStatus(commande, event.target.value as OrderStatus)} style={{ background: C.grisDark, color: C.blanc, border: `1px solid ${C.border}`, padding: 9 }}>
                  {ORDER_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="top-clients-title" style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: 24, marginTop: 24 }}>
        <h2 id="top-clients-title" style={{ color: C.rose, fontSize: 12, textTransform: "uppercase", letterSpacing: ".2em", marginTop: 0 }}>Top clients</h2>
        {topClients.length === 0 ? <p style={{ color: C.gris }}>Aucun client.</p> : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse" }}>
              <caption className="sr-only">Classement des huit clients avec le plus de points cumulés</caption>
              <thead>
                <tr style={{ color: C.gris, textAlign: "left", fontSize: 11, borderBottom: `1px solid ${C.border}` }}>
                  <th scope="col" style={{ padding: "10px 12px" }}>Rang</th>
                  <th scope="col" style={{ padding: "10px 12px" }}>Client</th>
                  <th scope="col" style={{ padding: "10px 12px" }}>Solde actuel</th>
                  <th scope="col" style={{ padding: "10px 12px" }}>Points cumulés</th>
                  <th scope="col" style={{ padding: "10px 12px" }}>Niveau</th>
                  <th scope="col" style={{ padding: "10px 12px" }}>Achats</th>
                </tr>
              </thead>
              <tbody>
                {topClients.map((client, index) => (
                  <tr key={client.id} style={{ borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>
                    <td style={{ padding: "12px", color: index < 3 ? C.rose : C.gris, fontWeight: 900 }}>{index + 1}</td>
                    <td style={{ padding: "12px", fontWeight: 700 }}>{client.nomPrenom}<small style={{ display: "block", color: C.gris, fontWeight: 400 }}>{client.code}</small></td>
                    <td style={{ padding: "12px" }}>{client.points} pts</td>
                    <td style={{ padding: "12px", color: C.rose, fontWeight: 700 }}>{client.pointsTotal} pts</td>
                    <td style={{ padding: "12px" }}>{client.level ?? client.niveau ?? 0}</td>
                    <td style={{ padding: "12px" }}>{client.achats}</td>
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
