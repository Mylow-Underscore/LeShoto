"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ClientDTO, CommandeDTO } from "@/types/api";

type AdminDataContextValue = {
  clients: ClientDTO[];
  commandes: CommandeDTO[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  setClients: React.Dispatch<React.SetStateAction<ClientDTO[]>>;
  setCommandes: React.Dispatch<React.SetStateAction<CommandeDTO[]>>;
};

const AdminDataContext = createContext<AdminDataContextValue | null>(null);

export function AdminDataProvider({ children }: { children: React.ReactNode }) {
  const [clients, setClients] = useState<ClientDTO[]>([]);
  const [commandes, setCommandes] = useState<CommandeDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [clientsResponse, commandesResponse] = await Promise.all([
        fetch("/api/clients"),
        fetch("/api/commandes/admin"),
      ]);

      if (clientsResponse.status === 401 || commandesResponse.status === 401) {
        router.replace("/login");
        return;
      }
      if (clientsResponse.status === 403 || commandesResponse.status === 403) {
        router.replace("/compte");
        return;
      }
      if (!clientsResponse.ok || !commandesResponse.ok) {
        throw new Error("Impossible de charger les données d'administration.");
      }

      const [clientsData, commandesData] = await Promise.all([
        clientsResponse.json(),
        commandesResponse.json(),
      ]);
      setClients(clientsData.clients ?? []);
      setCommandes(commandesData.commandes ?? []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossible de charger les données.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;

    async function authorizeAndLoad() {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();
        if (!response.ok) {
          router.replace("/login");
          return;
        }
        if (!data.isAdmin) {
          router.replace("/compte");
          return;
        }
        if (active) await refresh();
      } catch {
        if (active) router.replace("/login");
      }
    }

    authorizeAndLoad();
    return () => { active = false; };
  }, [refresh, router]);

  const value = useMemo(() => ({
    clients,
    commandes,
    loading,
    error,
    refresh,
    setClients,
    setCommandes,
  }), [clients, commandes, loading, error, refresh]);

  return <AdminDataContext.Provider value={value}>{children}</AdminDataContext.Provider>;
}

export function useAdminData() {
  const context = useContext(AdminDataContext);
  if (!context) throw new Error("useAdminData doit être utilisé dans AdminDataProvider.");
  return context;
}
