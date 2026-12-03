"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useComptaData } from "@/components/compta/ComptaDataProvider";
import { C, DataState } from "@/components/admin/ui";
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
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4" style={{ marginBottom: 24 }}>
        {[
          ["Total clients", clients.length],
          ["Avec e-mail", clients.filter((client) => client.email).length],
          ["Avec téléphone", clients.filter((client) => client.tel).length],
          ["Bons disponibles", clients.reduce((total, client) => total + client.bonus, 0)],
        ].map(([label, value]) => (
          <div key={label} style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: 16 }}>
            <p style={{ color: C.gris, fontSize: 10, textTransform: "uppercase", margin: "0 0 4px" }}>{label}</p>
            <p style={{ color: C.rose, fontSize: 24, fontWeight: 900, margin: 0 }}>{value}</p>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: 16 }}>
        <h2 id="compta-clients-title" style={{ color: C.rose, fontSize: 13, textTransform: "uppercase", letterSpacing: ".2em" }}>Clients ({displayedClients.length})</h2>
        <label htmlFor="compta-client-search" style={{ display: "block", color: C.gris, fontSize: 11, marginBottom: 6 }}>Rechercher par nom, code, e-mail ou téléphone</label>
        <input id="compta-client-search" type="search" value={search} onChange={(event) => updateSearch(event.target.value)} placeholder="Au moins 2 caractères" style={{ width: "100%", maxWidth: 520, background: C.grisDark, color: C.blanc, border: `1px solid ${C.border}`, padding: 12, boxSizing: "border-box" }} />
        <div aria-live="polite" style={{ minHeight: 22, fontSize: 12 }}>
          {normalizedSearch.length === 1 ? <p style={{ color: C.gris }}>Saisissez au moins 2 caractères.</p> : null}
          {searchLoading ? <p role="status" style={{ color: C.gris }}>Recherche en cours…</p> : null}
          {searchError ? <p role="alert" style={{ color: C.error }}>{searchError}</p> : null}
        </div>
      </div>

      <div style={{ overflowX: "auto", border: `1px solid ${C.border}` }}>
        <table style={{ width: "100%", minWidth: 800, borderCollapse: "collapse", background: C.grisDark }}>
          <caption className="sr-only">Liste des clients et de leur fidélité</caption>
          <thead>
            <tr style={{ background: C.grisMid, color: C.gris, textAlign: "left", fontSize: 11 }}>
              {["Nom", "Points actuels", "Points cumulés", "Bons", "Téléphone", "Code", "Depuis"].map((heading) => <th key={heading} scope="col" style={{ padding: 12 }}>{heading}</th>)}
            </tr>
          </thead>
          <tbody>
            {displayedClients.length === 0 ? <tr><td colSpan={7} style={{ padding: 28, textAlign: "center", color: C.gris }}>Aucun client trouvé.</td></tr> : null}
            {displayedClients.map((client) => (
              <tr key={client.id} style={{ borderTop: `1px solid ${C.border}`, fontSize: 12 }}>
                <td style={{ padding: 12 }}><strong>{client.nomPrenom}</strong><small style={{ display: "block", color: C.gris }}>{client.email || "E-mail non renseigné"}</small></td>
                <td style={{ padding: 12 }}>{client.points}</td>
                <td style={{ padding: 12 }}>{client.pointsTotal}</td>
                <td style={{ padding: 12 }}>{client.bonus}</td>
                <td style={{ padding: 12 }}>{client.tel || "Non renseigné"}</td>
                <td style={{ padding: 12, color: C.rose }}>{client.code}</td>
                <td style={{ padding: 12 }}>{formatDate(client.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.section>
  );
}
