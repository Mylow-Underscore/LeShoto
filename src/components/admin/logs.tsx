"use client";

import { useEffect, useState } from "react";

interface Log {
  id: number;
  clientCode: string;
  pointsGagnes: number;
  pointsUtilises: number;
  description: string | null;
  createdAt: string;
}

const formatDate = (value: string) => new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
}).format(new Date(value));

export default function Logs() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadLogs() {
      try {
        const response = await fetch("/api/clients/logs", { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Impossible de charger l'historique.");
        setLogs(data.logs ?? []);
      } catch (reason) {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "Impossible de charger l'historique.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadLogs();
    return () => controller.abort();
  }, []);

  return (
    <section className="mt-4" aria-labelledby="logs-title">
      <h2 id="logs-title" className="text-xl font-bold mb-4">Historique des points</h2>
      {loading ? <p role="status" className="text-gray-500 py-4">Chargement de l’historique…</p> : null}
      {error ? <p role="alert" className="text-red-500 py-4">{error}</p> : null}
      {!loading && !error && logs.length === 0 ? (
        <p className="text-gray-500 py-4">Aucun historique.</p>
      ) : null}
      {!loading && !error && logs.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full bg-white dark:bg-gray-800 rounded-md divide-y divide-gray-200 dark:divide-gray-700">
            <caption className="sr-only">Derniers mouvements de points fidélité</caption>
            <thead>
              <tr className="border-b bg-gray-50 dark:bg-gray-700">
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-200">ID</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-200">Client</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-200">Points gagnés</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-200">Points utilisés</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-200">Description</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-200">Création</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-6 py-3 text-sm text-gray-900 dark:text-gray-100">{log.id}</td>
                  <td className="px-6 py-3 text-sm text-gray-900 dark:text-gray-100">{log.clientCode}</td>
                  <td className="px-6 py-3 text-sm text-gray-900 dark:text-gray-100">{log.pointsGagnes}</td>
                  <td className="px-6 py-3 text-sm text-gray-900 dark:text-gray-100">{log.pointsUtilises}</td>
                  <td className="px-6 py-3 text-sm text-gray-900 dark:text-gray-100">{log.description ?? "—"}</td>
                  <td className="px-6 py-3 text-sm text-gray-900 dark:text-gray-100">{formatDate(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
