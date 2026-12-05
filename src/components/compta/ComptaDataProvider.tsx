"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ClientDTO } from "@/types/api";

type MonthlyStats = {
  pointsDepenses: number;
  equivalentCentimes: number;
  operations: number;
};

type ComptaDataContextValue = {
  clients: ClientDTO[];
  monthlyStats: MonthlyStats;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
};

const ComptaDataContext = createContext<ComptaDataContextValue | null>(null);
const emptyMonthlyStats: MonthlyStats = { pointsDepenses: 0, equivalentCentimes: 0, operations: 0 };

export function ComptaDataProvider({ children }: { children: React.ReactNode }) {
  const [clients, setClients] = useState<ClientDTO[]>([]);
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats>(emptyMonthlyStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [clientsResponse, statsResponse] = await Promise.all([
        fetch("/api/clients"),
        fetch("/api/compta/stats"),
      ]);

      if (clientsResponse.status === 401 || statsResponse.status === 401) {
        router.replace("/login");
        return;
      }
      if (clientsResponse.status === 403 || statsResponse.status === 403) {
        router.replace("/compte");
        return;
      }
      if (!clientsResponse.ok || !statsResponse.ok) {
        throw new Error("Impossible de charger les données comptables.");
      }

      const [clientsData, statsData] = await Promise.all([
        clientsResponse.json(),
        statsResponse.json(),
      ]);
      setClients(clientsData.clients ?? []);
      setMonthlyStats({
        pointsDepenses: statsData.pointsDepenses ?? 0,
        equivalentCentimes: statsData.equivalentCentimes ?? 0,
        operations: statsData.operations ?? 0,
      });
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
        if (!data.isCompta) {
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

  const value = useMemo(
    () => ({ clients, monthlyStats, loading, error, refresh }),
    [clients, monthlyStats, loading, error, refresh],
  );

  return <ComptaDataContext.Provider value={value}>{children}</ComptaDataContext.Provider>;
}

export function useComptaData() {
  const context = useContext(ComptaDataContext);
  if (!context) throw new Error("useComptaData doit être utilisé dans ComptaDataProvider.");
  return context;
}
