"use client";

import { useEffect, useState } from "react";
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
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-[11px] text-[#BFBFBF]">{label}</label>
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
        className="box-border w-full border border-[#222222] bg-[#1A1A1A] p-[11px] text-[#FFFFFF]"
      />

      <div aria-live="polite" className="min-h-[18px] text-[11px]">
        {loading ? <span role="status" className="text-[#BFBFBF]">Recherche en cours…</span> : null}
        {error ? <span role="alert" className="text-[#FF4444]">{error}</span> : null}
      </div>

      {showResults ? (
        <ul
          id={`${id}-results`}
          role="listbox"
          aria-label={`Résultats pour ${label}`}
          className="absolute inset-x-0 top-[calc(100%_-_14px)] z-50 m-0 max-h-[300px] list-none overflow-y-auto border border-[#222222] bg-[#111111] p-0 shadow-[0_12px_30px_rgba(0,0,0,.45)]"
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
              className={`cursor-pointer border-b border-[#222222] px-3 py-[11px] text-[#FFFFFF] ${index === activeIndex ? "bg-[#80004E]" : "bg-transparent"}`}
            >
              <strong className="block text-[13px]">{client.nomPrenom}</strong>
              <span className="text-[11px] text-[#BFBFBF]">{client.code} · {resultMeta(client)}</span>
            </li>
          ))}
          {!loading && !error && results.length === 0 ? (
            <li className="p-3 text-[12px] text-[#BFBFBF]">Aucun client trouvé.</li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
