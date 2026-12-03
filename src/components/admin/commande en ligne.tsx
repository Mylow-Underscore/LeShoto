"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import { C, DataState } from "@/components/admin/ui";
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
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
        <div>
          <h2 id="online-orders-title" style={{ color: C.rose, fontSize: 13, textTransform: "uppercase", letterSpacing: ".2em", margin: "0 0 6px" }}>Commandes en ligne</h2>
          <p style={{ color: C.gris, fontSize: 13, margin: 0 }}>{filteredOrders.length} affichée(s) · CA récupéré : {formatPrice(recoveredCents)}</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div>
            <label htmlFor="order-search" className="sr-only">Rechercher une commande</label>
            <input id="order-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom, code ou #ID" style={{ background: C.grisDark, color: C.blanc, border: `1px solid ${C.border}`, padding: 10 }} />
          </div>
          <div>
            <label htmlFor="order-status-filter" className="sr-only">Filtrer par statut</label>
            <select id="order-status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "tous" | OrderStatus)} style={{ background: C.grisDark, color: C.blanc, border: `1px solid ${C.border}`, padding: 10 }}>
              <option value="tous">Tous les statuts</option>
              {ORDER_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div aria-live="polite">
        {statusError ? <p role="alert" style={{ color: C.error }}>{statusError}</p> : null}
        {message ? <p style={{ color: C.success }}>{message}</p> : null}
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        {filteredOrders.length === 0 ? <p style={{ color: C.gris, padding: 24, background: C.grisDark }}>Aucune commande ne correspond aux filtres.</p> : null}
        {filteredOrders.map((commande) => (
          <article key={commande.id} style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: 20 }}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_auto] md:items-start">
              <div>
                <h3 style={{ margin: "0 0 5px", fontSize: 17 }}>#{commande.id} · {commande.clientNom}</h3>
                <p style={{ color: C.gris, fontSize: 12, margin: "0 0 4px" }}>{commande.clientCode} · {formatDateTime(commande.createdAt)}</p>
                <p style={{ color: C.gris, fontSize: 12, margin: 0 }}>{ORDER_STATUS_LABELS[commande.statut]}{commande.statut === "recuperee" ? ` · +${pointsFromCents(commande.total)} pts` : ""}</p>
              </div>
              <strong style={{ color: C.rose, fontSize: 20 }}>{formatPrice(commande.total)}</strong>
              <div>
                <label htmlFor={`online-status-${commande.id}`} className="sr-only">Statut de la commande {commande.id}</label>
                <select id={`online-status-${commande.id}`} value={commande.statut} disabled={updatingId !== null} onChange={(event) => updateStatus(commande.id, event.target.value as OrderStatus)} style={{ background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, padding: 10 }}>
                  {ORDER_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>
            </div>
            <details style={{ marginTop: 16 }}>
              <summary style={{ color: C.gris, cursor: "pointer" }}>Voir les détails ({commande.lignes.length} ligne(s))</summary>
              <div style={{ overflowX: "auto", marginTop: 12 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead><tr style={{ color: C.gris, textAlign: "left" }}><th scope="col">Produit</th><th scope="col">Quantité</th><th scope="col">Prix unitaire</th></tr></thead>
                  <tbody>
                    {commande.lignes.map((ligne, index) => (
                      <tr key={ligne.id ?? `${ligne.produit}-${index}`} style={{ borderTop: `1px solid ${C.border}` }}>
                        <td style={{ padding: "10px 10px 10px 0" }}>{ligne.produit}{ligne.modele ? ` (${ligne.modele})` : ""}{ligne.noteClient ? <small style={{ display: "block", color: C.gris }}>{ligne.noteClient}</small> : null}</td>
                        <td>×{ligne.quantite}</td>
                        <td>{formatPrice(ligne.prix)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {commande.noteGlobale ? <p style={{ color: C.gris, fontSize: 12 }}>Note : {commande.noteGlobale}</p> : null}
            </details>
          </article>
        ))}
      </div>
    </motion.section>
  );
}
