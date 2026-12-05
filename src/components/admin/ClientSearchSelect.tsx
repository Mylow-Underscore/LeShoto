"use client";

import { useEffect, useState } from "react";
import { C } from "@/components/admin/ui";
import type { ClientDTO } from "@/types/api";

type ClientSearchSelectProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSelect: (client: ClientDTO) => void;
  placeholder?: string;
  required?: boolean;
  resultMeta?: (client: ClientDTO) => string;
};

export function ClientSearchSelect({
  id,
  label,
  value,
  onChange,
  onSelect,
  placeholder = "Nom, code, e-mail ou téléphone…",
  required = false,
  resultMeta = (client) => `${client.points} pts`,
}: ClientSearchSelectProps) {
  const [results, setResults] = useState<ClientDTO[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectionMade, setSelectionMade] = useState(false);

  useEffect(() => {
    const query = value.trim();
    if (selectionMade || query.length < 2) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`/api/clients/search?q=${encodeURIComponent(query)}&limit=10`, {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Recherche indisponible.");

        setResults(data.clients ?? []);
        setActiveIndex(0);
        setOpen(true);
      } catch (reason) {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setResults([]);
        setError(reason instanceof Error ? reason.message : "Recherche indisponible.");
        setOpen(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [value, selectionMade]);

  function updateValue(nextValue: string) {
    onChange(nextValue);
    setSelectionMade(false);
    setOpen(nextValue.trim().length >= 2);
    setActiveIndex(0);
    if (nextValue.trim().length < 2) {
      setResults([]);
      setError("");
      setLoading(false);
    }
  }

  function selectClient(client: ClientDTO) {
    onSelect(client);
    setSelectionMade(true);
    setOpen(false);
    setResults([]);
    setError("");
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open || results.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => (current - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      selectClient(results[activeIndex] ?? results[0]);
    }
  }

  const showResults = open && value.trim().length >= 2 && !selectionMade;

  return (
    <div style={{ position: "relative" }}>
      <label htmlFor={id} style={{ display: "block", color: C.gris, fontSize: 11, marginBottom: 6 }}>{label}</label>
      <input
        id={id}
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showResults}
        aria-controls={`${id}-results`}
        aria-activedescendant={showResults && results[activeIndex] ? `${id}-option-${results[activeIndex].id}` : undefined}
        autoComplete="off"
        required={required}
        value={value}
        onChange={(event) => updateValue(event.target.value)}
        onFocus={() => { if (value.trim().length >= 2 && !selectionMade) setOpen(true); }}
        onBlur={(event) => {
          if (!event.currentTarget.parentElement?.contains(event.relatedTarget as Node | null)) setOpen(false);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        style={{ width: "100%", background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, padding: 11, boxSizing: "border-box" }}
      />

      <div aria-live="polite" style={{ minHeight: 18, fontSize: 11 }}>
        {loading ? <span role="status" style={{ color: C.gris }}>Recherche en cours…</span> : null}
        {error ? <span role="alert" style={{ color: C.error }}>{error}</span> : null}
      </div>

      {showResults ? (
        <ul
          id={`${id}-results`}
          role="listbox"
          aria-label={`Résultats pour ${label}`}
          style={{ position: "absolute", zIndex: 50, top: "calc(100% - 14px)", left: 0, right: 0, maxHeight: 300, overflowY: "auto", margin: 0, padding: 0, listStyle: "none", background: C.grisDark, border: `1px solid ${C.border}`, boxShadow: "0 12px 30px rgba(0,0,0,.45)" }}
        >
          {results.map((client, index) => (
            <li
              id={`${id}-option-${client.id}`}
              key={client.id}
              role="option"
              aria-selected={index === activeIndex}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectClient(client)}
              onMouseEnter={() => setActiveIndex(index)}
              style={{ padding: "11px 12px", background: index === activeIndex ? C.bordeaux : "transparent", color: C.blanc, cursor: "pointer", borderBottom: `1px solid ${C.border}` }}
            >
              <strong style={{ display: "block", fontSize: 13 }}>{client.nomPrenom}</strong>
              <span style={{ color: C.gris, fontSize: 11 }}>{client.code} · {resultMeta(client)}</span>
            </li>
          ))}
          {!loading && !error && results.length === 0 ? (
            <li style={{ padding: 12, color: C.gris, fontSize: 12 }}>Aucun client trouvé.</li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
