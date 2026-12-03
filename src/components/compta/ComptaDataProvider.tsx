"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ClientDTO } from "@/types/api";

type ComptaDataContextValue = {
  clients: ClientDTO[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
};

const ComptaDataContext = createContext<ComptaDataContextValue | null>(null);

export function ComptaDataProvider({ children }: { children: React.ReactNode }) {
  const [clients, setClients] = useState<ClientDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/clients");
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (response.status === 403) {
        router.replace("/compte");
        return;
      }
      if (!response.ok) throw new Error("Impossible de charger les clients.");
      const data = await response.json();
      setClients(data.clients ?? []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Impossible de charger les clients.");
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

  const value = useMemo(() => ({ clients, loading, error, refresh }), [clients, loading, error, refresh]);
  return <ComptaDataContext.Provider value={value}>{children}</ComptaDataContext.Provider>;
}

export function useComptaData() {
  const context = useContext(ComptaDataContext);
  if (!context) throw new Error("useComptaData doit être utilisé dans ComptaDataProvider.");
  return context;
}
