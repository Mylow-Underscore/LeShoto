"use client";

import { useState } from "react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import type { OrderStatus } from "@/types/api";

export function useCommandeStatus() {
  const { setCommandes, refresh } = useAdminData();
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function updateStatus(id: number, statut: OrderStatus) {
    if (updatingId !== null) return;
    setUpdatingId(id);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/commandes/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, statut }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Impossible de modifier le statut.");

      setCommandes((current) => current.map((commande) => commande.id === id ? data.commande : commande));
      if (data.pointsCredites || data.pointsRetires) await refresh();
      setMessage(data.message ?? `Commande #${id} mise à jour.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossible de modifier le statut.");
    } finally {
      setUpdatingId(null);
    }
  }

  return { updatingId, message, error, updateStatus };
}
