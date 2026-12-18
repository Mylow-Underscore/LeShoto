"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Check, Plus, Search } from "lucide-react";
import { formatPrice } from "@/lib/catalog";
import { shotoImageLoader } from "@/lib/imageLoader";
import type { BoutiqueCatalogItem, BoutiqueCategory } from "@/types/boutique";

const CATEGORIES: readonly BoutiqueCategory[] = ["Mangas", "Coques", "Goodies", "Figurines"];
const PAGE_SIZE = 60;

type CatalogGridProps = {
  adding: string | null;
  added: string | null;
  onAdd: (item: BoutiqueCatalogItem) => void;
};

type CatalogResponse = {
  items?: BoutiqueCatalogItem[];
  total?: number;
  error?: string;
};

function CatalogImage({ item }: { item: BoutiqueCatalogItem }) {
  if (item.image.startsWith("/boutique/")) {
    return (
      <Image
        loader={shotoImageLoader}
        src={item.image}
        alt={item.imageAlt}
        fill
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
        className="object-cover"
      />
    );
  }

  return (
    <Image
      src={item.image}
      alt={item.imageAlt}
      fill
      unoptimized
      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
      className="object-cover"
    />
  );
}

export function CatalogGrid({ adding, added, onAdd }: CatalogGridProps) {
  const [category, setCategory] = useState<BoutiqueCategory>("Mangas");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<BoutiqueCatalogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  const loadCatalog = useCallback(async (nextCategory: BoutiqueCategory, nextQuery: string, offset: number) => {
    const currentRequest = ++requestId.current;
    await Promise.resolve();
    if (currentRequest !== requestId.current) return;
    if (offset === 0) setLoading(true);
    else setLoadingMore(true);
    setError("");

    try {
      const params = new URLSearchParams({
        category: nextCategory,
        q: nextQuery,
        offset: String(offset),
        limit: String(PAGE_SIZE),
      });
      const response = await fetch(`/api/boutique/catalog?${params}`);
      const data = await response.json() as CatalogResponse;
      if (!response.ok) throw new Error(data.error ?? "Impossible de charger le catalogue.");
      if (currentRequest !== requestId.current) return;

      const nextItems = data.items ?? [];
      setItems((currentItems) => offset === 0 ? nextItems : [...currentItems, ...nextItems]);
      setTotal(data.total ?? nextItems.length);
    } catch (reason) {
      if (currentRequest !== requestId.current) return;
      setError(reason instanceof Error ? reason.message : "Impossible de charger le catalogue.");
      if (offset === 0) setItems([]);
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => void loadCatalog(category, query, 0), 0);
    return () => window.clearTimeout(timeout);
  }, [category, loadCatalog, query]);

  const canLoadMore = items.length < total;
  const shownCount = useMemo(() => items.length, [items.length]);

  function changeCategory(nextCategory: BoutiqueCategory) {
    setCategory(nextCategory);
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(searchInput.trim());
  }

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div role="group" aria-label="Choisir une catégorie" className="flex flex-wrap gap-2">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() => changeCategory(item)}
              className={`cursor-pointer border px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.12em] ${category === item ? "border-[#FF66C4] bg-[#FF66C4] text-[#0A0A0F]" : "border-[#2A2A40] bg-transparent text-[#8B88A8]"}`}
            >
              {item}
            </button>
          ))}
        </div>

        <search className="w-full lg:w-[360px]">
          <form aria-label={`Rechercher dans les ${category}`} onSubmit={submitSearch} className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <label htmlFor="catalog-search" className="sr-only">Rechercher un {category === "Coques" ? "modèle" : "manga"} ou un accessoire</label>
              <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8B88A8]" />
              <input
                id="catalog-search"
                name="q"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={`Rechercher dans ${category}…`}
                className="box-border min-h-[46px] w-full border border-[#2A2A40] bg-[#12121A] py-2.5 pl-9 pr-3 text-[#F5F0FF]"
              />
            </div>
            <button type="submit" className="cursor-pointer border border-[#FF66C4] bg-transparent px-4 text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#FF66C4]">Rechercher</button>
          </form>
        </search>
      </div>

      <div aria-live="polite" aria-atomic="true" className="mb-4 min-h-[24px] text-[12px] text-[#8B88A8]">
        {loading ? "Chargement du catalogue…" : error ? null : `${total} article${total > 1 ? "s" : ""} · ${shownCount} affiché${shownCount > 1 ? "s" : ""}`}
      </div>

      {error ? (
        <div role="alert" className="mb-5 border border-[#FF4444] bg-[#2A1015] p-4 text-[13px] text-[#FFB4B4]">
          {error}{" "}
          <button type="button" onClick={() => void loadCatalog(category, query, 0)} className="cursor-pointer border-none bg-transparent p-0 font-bold text-[#FFFFFF] underline">Réessayer</button>
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" aria-hidden="true">
          {Array.from({ length: 10 }, (_, index) => <div key={index} className="aspect-[3/4] animate-pulse bg-[#151521]" />)}
        </div>
      ) : items.length === 0 ? (
        <p className="border border-[#2A2A40] bg-[#12121A] p-8 text-center text-[#8B88A8]">Aucun article ne correspond à cette recherche.</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3 xl:grid-cols-5">
          {items.map((item) => (
            <li key={item.id}>
              <article className="flex h-full flex-col border border-[#2A2A40] bg-[#12121A]">
                <div className="relative aspect-[3/4] overflow-hidden bg-[#1A1A26]">
                  <CatalogImage item={item} />
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3.5">
                  <header>
                    <p className="m-0 mb-1.5 text-[9px] font-extrabold uppercase tracking-[0.15em] text-[#FF66C4]">{item.category}</p>
                    <h3 className="m-0 text-[14px] leading-[1.25] text-[#F5F0FF]">{item.name}</h3>
                  </header>
                  <p className="m-0 text-[11px] leading-[1.5] text-[#8B88A8]">{item.description}</p>
                  <footer className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <strong className="text-[15px] text-[#F0C040]">{item.priceCents > 0 ? formatPrice(item.priceCents) : "Prix à définir"}</strong>
                    <button
                      type="button"
                      aria-label={added === item.id ? `${item.name} ajouté au panier` : `Ajouter ${item.name} au panier`}
                      disabled={adding === item.id || !item.available}
                      onClick={() => onAdd(item)}
                      className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border text-[#F5F0FF] ${added === item.id ? "border-[#4FD080] bg-[#173522]" : "border-[#2A2A40] bg-[#1A1A26]"} ${adding === item.id ? "cursor-wait" : ""} disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      {added === item.id ? <Check size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
                    </button>
                  </footer>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {!loading && canLoadMore ? (
        <div className="mt-6 text-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void loadCatalog(category, query, items.length)}
            className="min-h-[48px] cursor-pointer border border-[#FF66C4] bg-transparent px-6 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#FF66C4] disabled:cursor-wait disabled:opacity-60"
          >
            {loadingMore ? "Chargement…" : "Afficher plus d’articles"}
          </button>
        </div>
      ) : null}
    </div>
  );
}