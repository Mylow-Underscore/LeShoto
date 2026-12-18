"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useComptaData } from "@/components/compta/ComptaDataProvider";
import { DataState } from "@/components/admin/ui";
import { formatDate } from "@/lib/format";
import type { ClientDTO } from "@/types/api";

export const Clients = () => {
  const { clients, loading, error, refresh } = useComptaData();
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<ClientDTO[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    const query = search.trim();
    if (query.length < 2) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchError("");
      try {
        const response = await fetch(`/api/clients/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Recherche indisponible.");
        setSearchResults(data.clients ?? []);
        setSearchQuery(query);
      } catch (reason) {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setSearchResults([]);
        setSearchQuery(query);
        setSearchError(reason instanceof Error ? reason.message : "Recherche indisponible.");
      } finally {
        if (!controller.signal.aborted) setSearchLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [search]);

  function updateSearch(value: string) {
    setSearch(value);
    if (value.trim().length < 2) {
      setSearchResults([]);
      setSearchQuery("");
      setSearchError("");
      setSearchLoading(false);
    }
  }

  if (loading || error) return <DataState loading={loading} error={error} onRetry={refresh} />;

  const normalizedSearch = search.trim();
  const displayedClients = !normalizedSearch
    ? clients
    : normalizedSearch.length >= 2 && searchQuery === normalizedSearch
      ? searchResults
      : [];

  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} aria-labelledby="compta-clients-title">
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Total clients", clients.length],
          ["Avec e-mail", clients.filter((client) => client.email).length],
          ["Avec téléphone", clients.filter((client) => client.tel).length],
          ["Bons disponibles", clients.reduce((total, client) => total + client.bonus, 0)],
        ].map(([label, value]) => (
          <div key={label} className="border border-[#222222] bg-[#111111] p-4">
            <p className="m-0 mb-1 text-[10px] uppercase text-[#BFBFBF]">{label}</p>
            <p className="m-0 text-2xl font-black text-[#FF66C4]">{value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4">
        <h2 id="compta-clients-title" className="text-[13px] uppercase tracking-[0.2em] text-[#FF66C4]">Clients ({displayedClients.length})</h2>
        <label htmlFor="compta-client-search" className="mb-1.5 block text-[11px] text-[#BFBFBF]">Rechercher par nom, code, e-mail ou téléphone</label>
        <input id="compta-client-search" type="search" value={search} onChange={(event) => updateSearch(event.target.value)} placeholder="Au moins 2 caractères" className="box-border w-full max-w-[520px] border border-[#222222] bg-[#111111] p-3 text-[#F5F0FF]" />
        <div aria-live="polite" className="min-h-[22px] text-xs">
          {normalizedSearch.length === 1 ? <p className="text-[#BFBFBF]">Saisissez au moins 2 caractères.</p> : null}
          {searchLoading ? <p role="status" className="text-[#BFBFBF]">Recherche en cours…</p> : null}
          {searchError ? <p role="alert" className="text-[#FF4444]">{searchError}</p> : null}
        </div>
      </div>

      <div className="overflow-x-auto border border-[#222222]">
        <table className="w-full min-w-[800px] border-collapse bg-[#111111]">
          <caption className="sr-only">Liste des clients et de leur fidélité</caption>
          <thead>
            <tr className="bg-[#1A1A1A] text-left text-[11px] text-[#BFBFBF]">
              {["Nom", "Points actuels", "Points cumulés", "Bons", "Téléphone", "Code", "Depuis"].map((heading) => <th key={heading} scope="col" className="p-3">{heading}</th>)}
            </tr>
          </thead>
          <tbody>
            {displayedClients.length === 0 ? <tr><td colSpan={7} className="p-7 text-center text-[#BFBFBF]">Aucun client trouvé.</td></tr> : null}
            {displayedClients.map((client) => (
              <tr key={client.id} className="border-t border-[#222222] text-xs">
                <td className="p-3"><strong>{client.nomPrenom}</strong><small className="block text-[#BFBFBF]">{client.email || "E-mail non renseigné"}</small></td>
                <td className="p-3">{client.points}</td>
                <td className="p-3">{client.pointsTotal}</td>
                <td className="p-3">{client.bonus}</td>
                <td className="p-3">{client.tel || "Non renseigné"}</td>
                <td className="p-3 text-[#FF66C4]">{client.code}</td>
                <td className="p-3">{formatDate(client.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.section>
  );
}
