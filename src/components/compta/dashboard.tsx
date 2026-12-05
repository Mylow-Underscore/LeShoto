"use client";

import { motion } from "motion/react";
import { useComptaData } from "@/components/compta/ComptaDataProvider";
import { C, DataState, StatCard } from "@/components/admin/ui";
import { POINTS_BON, VALEUR_BON } from "@/constants";
import { formatPrice } from "@/lib/catalog";

export const Dashboard = () => {
  const { clients, monthlyStats, loading, error, refresh } = useComptaData();

  if (loading || error) return <DataState loading={loading} error={error} onRetry={refresh} />;

  const topClients = [...clients].sort((a, b) => b.pointsTotal - a.pointsTotal).slice(0, 8);
  const maxPoints = topClients[0]?.pointsTotal ?? 0;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" style={{ marginBottom: 32 }}>
        <StatCard label="Clients" value={clients.length} color={C.rose} />
        <StatCard label="Bons actifs" value={clients.reduce((total, client) => total + client.bonus, 0)} color={C.warning} sub={`${POINTS_BON} pts = ${VALEUR_BON}€`} />
        <StatCard
          label="Points dépensés ce mois"
          value={`${monthlyStats.pointsDepenses} pts`}
          color={C.success}
          sub={`Équivalent : ${formatPrice(monthlyStats.equivalentCentimes)}`}
        />
      </div>

      <section aria-labelledby="loyalty-top-title" style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: 24 }}>
        <h2 id="loyalty-top-title" style={{ color: C.rose, fontSize: 12, textTransform: "uppercase", letterSpacing: ".2em" }}>Top fidélité</h2>
        {topClients.length === 0 ? <p style={{ color: C.gris }}>Aucun client.</p> : null}
        <div style={{ display: "grid", gap: 14 }}>
          {topClients.map((client, index) => {
            const percentage = maxPoints > 0 ? (client.pointsTotal / maxPoints) * 100 : 0;
            return (
              <div key={client.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ color: index < 3 ? C.rose : C.gris, fontWeight: 900, width: 22 }}>{index + 1}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 4 }}>
                    <span style={{ fontSize: 13 }}>{client.nomPrenom}</span>
                    <span style={{ color: C.rose, fontSize: 12 }}>{client.pointsTotal} pts</span>
                  </div>
                  <div role="img" aria-label={`${Math.round(percentage)} % du meilleur cumul`} style={{ background: C.grisMid, height: 4 }}>
                    <motion.div initial={{ width: 0 }} animate={{ width: `${percentage}%` }} style={{ height: "100%", background: C.rose }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
