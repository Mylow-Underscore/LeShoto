"use client";

import { useState, useEffect } from "react";
import { prisma } from "@/lib/prisma";

interface Log {
  id: number;
  clientCode: string;
  pointsGagnes: number;
  pointsUtilises: number;
  description: string;
  createdAt: string;
}

export default function Logs() {
  const [logs, setLogs] = useState<Log[]>([]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  useEffect(() => {
    setLogs(prisma.logs_Points_Fidelite.findMany({ where: { clientCode: "" } }));
  }, []);

  return (
    <div className="mt-4">
      <h2 className="text-xl font-bold mb-4">Historic des points (Logs)</h2>
      {logs.length === 0 ? (
        <p className="text-gray-500 py-4">Aucun historique.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full bg-white dark:bg-gray-800 rounded-md divide-y divide-gray-200 dark:divide-gray-700">
            <thead>
              <tr className="border-b bg-gray-50 dark:border-gray-700">
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-200">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-200">Points Gagnés</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-200">Points Utilisés</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-200">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-200">Création</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-6 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">{log.id}</td>
                  <td className="px-6 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">{log.clientCode}</td>
                  <td className="px-6 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">{log.pointsGagnes ?? 0}</td>
                  <td className="px-6 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">{log.pointsUtilises ?? 0}</td>
                  <td className="px-6 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">{log.description ?? '-'}</td>
                  <td className="px-6 py-3 text-sm font-medium text-gray-900 dark:text-gray-100">{formatDate(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Logs;
