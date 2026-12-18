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
      <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Clients" value={clients.length} color={C.rose} />
        <StatCard label="Bons actifs" value={clients.reduce((total, client) => total + client.bonus, 0)} color={C.warning} sub={`${POINTS_BON} pts = ${VALEUR_BON}€`} />
        <StatCard
          label="Points dépensés ce mois"
          value={`${monthlyStats.pointsDepenses} pts`}
          color={C.success}
          sub={`Équivalent : ${formatPrice(monthlyStats.equivalentCentimes)}`}
        />
      </div>

      <section aria-labelledby="loyalty-top-title" className="border border-[#222222] bg-[#111111] p-6">
        <h2 id="loyalty-top-title" className="text-xs uppercase tracking-[0.2em] text-[#FF66C4]">Top fidélité</h2>
        {topClients.length === 0 ? <p className="text-[#BFBFBF]">Aucun client.</p> : null}
        <div className="grid gap-3.5">
          {topClients.map((client, index) => {
            const percentage = maxPoints > 0 ? (client.pointsTotal / maxPoints) * 100 : 0;
            return (
              <div key={client.id} className="flex items-center gap-3">
                <span className={`w-[22px] font-black ${index < 3 ? "text-[#FF66C4]" : "text-[#BFBFBF]"}`}>{index + 1}</span>
                <div className="flex-1">
                  <div className="mb-1 flex justify-between gap-3">
                    <span className="text-[13px]">{client.nomPrenom}</span>
                    <span className="text-xs text-[#FF66C4]">{client.pointsTotal} pts</span>
                  </div>
                  <div role="img" aria-label={`${Math.round(percentage)} % du meilleur cumul`} className="h-1 bg-[#1A1A1A]">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${percentage}%` }} className="h-full bg-[#FF66C4]" />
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
