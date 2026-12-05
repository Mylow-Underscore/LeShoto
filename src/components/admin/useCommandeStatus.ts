"use client";

import { useState } from "react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import type { CommandeDTO, OrderStatus } from "@/types/api";

export function useCommandeStatus() {
  const { setCommandes, refresh } = useAdminData();
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function updateStatus(commande: CommandeDTO, statut: OrderStatus) {
    if (updatingId !== null) return;
    setUpdatingId(commande.id);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/commandes/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: commande.id, statut, canal: commande.canal }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Impossible de modifier le statut.");

      setCommandes((current) => current.map((currentOrder) => (
        currentOrder.id === commande.id && currentOrder.canal === commande.canal
          ? data.commande
          : currentOrder
      )));
      if (data.pointsCredites || data.pointsRetires) await refresh();
      setMessage(data.message ?? `Commande #${commande.id} mise à jour.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossible de modifier le statut.");
    } finally {
      setUpdatingId(null);
    }
  }

  return { updatingId, message, error, updateStatus };
}
