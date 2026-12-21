"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Pencil, Plus, X } from "lucide-react";
import { formatPrice } from "@/lib/catalog";

const PAGE_SIZE = 60;

type StockType = "manga" | "coque";
type StockItem = {
  id: number;
  productId: string;
  type: StockType;
  name: string;
  details: string;
  quantity: number;
  reserved: number;
  available: number;
  priceCents: number;
};

type StockResponse = {
  items?: StockItem[];
  total?: number;
  error?: string;
};

const initialForm = {
  type: "manga" as StockType,
  title: "",
  publisher: "",
  tome: "1",
  brand: "",
  model: "",
  quantity: "1",
  price: "",
};

function parsePriceToCents(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [euros, decimals = ""] = normalized.split(".");
  const cents = Number(euros) * 100 + Number(decimals.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents >= 0 && cents <= 100_000_000 ? cents : null;
}

function LowStockSection() {
  const [category, setCategory] = useState<"tous" | StockType>("tous");
  const [items, setItems] = useState<StockItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  const load = useCallback(async (nextCategory: "tous" | StockType, offset: number) => {
    const currentRequest = ++requestId.current;
    if (offset === 0) setLoading(true);
    else setLoadingMore(true);
    setError("");
    try {
      const params = new URLSearchParams({ category: nextCategory, low: "1", offset: String(offset), limit: String(PAGE_SIZE) });
      const response = await fetch(`/api/admin/stock?${params}`);
      const data = await response.json() as StockResponse;
      if (!response.ok) throw new Error(data.error ?? "Impossible de charger le stock bas.");
      if (currentRequest !== requestId.current) return;
      const nextItems = data.items ?? [];
      setItems((currentItems) => offset === 0 ? nextItems : [...currentItems, ...nextItems]);
      setTotal(data.total ?? nextItems.length);
    } catch (reason) {
      if (currentRequest !== requestId.current) return;
      setError(reason instanceof Error ? reason.message : "Impossible de charger le stock bas.");
      if (offset === 0) setItems([]);
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => void load(category, 0), 0);
    return () => window.clearTimeout(timeout);
  }, [category, load]);

  return (
    <section aria-labelledby="low-stock-title" className="mt-10">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h2 id="low-stock-title" className="m-0 text-[13px] uppercase tracking-[.2em] text-[#FF4444]">
          ⚠ Stock bas — à réapprovisionner{!loading && !error ? ` (${total})` : ""}
        </h2>
        <div role="group" aria-label="Filtrer le stock bas par catégorie" className="flex gap-2">
          {(["tous", "manga", "coque"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
              className={`min-h-[44px] cursor-pointer border px-3 text-[11px] font-bold uppercase ${category === item ? "border-[#FF66C4] text-[#FF66C4]" : "border-[#222222] text-[#BFBFBF]"}`}
            >
              {item === "tous" ? "Tous" : item === "manga" ? "Mangas" : "Coques"}
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite" className="mb-4 min-h-[20px] text-[12px] text-[#BFBFBF]">
        {loading ? "Chargement…" : error ? null : total === 0 ? "Aucun article en stock bas." : `${items.length} affiché${items.length > 1 ? "s" : ""} sur ${total}`}
      </div>

      {error ? (
        <div role="alert" className="mb-4 border border-[#FF4444] bg-[#2A1015] p-4 text-[#FFB4B4]">
          {error}{" "}
          <button type="button" onClick={() => void load(category, 0)} className="cursor-pointer border-none bg-transparent p-0 font-bold text-[#FFFFFF] underline">Réessayer</button>
        </div>
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <p className="border border-[#222222] bg-[#111111] p-6 text-[#BFBFBF]">Aucun article en stock bas pour ce filtre.</p>
      ) : null}

      {items.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {items.map((item) => {
            const rupture = item.available === 0;
            return (
              <article
                key={item.id}
                className={`flex items-start justify-between gap-3 border p-4 ${rupture ? "border-[#FF4444] bg-[#2A1015]" : "border-[#F0C040] bg-[#241F0E]"}`}
              >
                <div className="min-w-0">
                  <p className="m-0 mb-1 text-[10px] font-extrabold uppercase tracking-[.15em]" style={{ color: rupture ? "#FF6B6B" : "#F0C040" }}>
                    {item.type === "manga" ? "Manga" : "Coque"} · {rupture ? "Rupture" : "Stock très faible"}
                  </p>
                  <h3 className="m-0 mb-1 text-[15px] text-[#FFFFFF]">{item.name}</h3>
                  <p className="m-0 text-[12px] text-[#BFBFBF]">{item.details}</p>
                </div>
                <div className="shrink-0 text-right">
                  <strong className="text-[22px] font-black leading-none" style={{ color: rupture ? "#FF6B6B" : "#F0C040" }}>{item.available}</strong>
                  <p className="m-0 mt-1 text-[10px] uppercase tracking-[.15em] text-[#BFBFBF]">dispo</p>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}

      {!loading && items.length < total ? (
        <div className="mt-5 text-center">
          <button type="button" disabled={loadingMore} onClick={() => void load(category, items.length)} className="min-h-[48px] cursor-pointer border border-[#FF66C4] bg-transparent px-6 text-[11px] font-extrabold uppercase tracking-[.12em] text-[#FF66C4] disabled:cursor-wait disabled:opacity-60">
            {loadingMore ? "Chargement…" : "Afficher plus"}
          </button>
        </div>
      ) : null}
    </section>
  );
}

export function Stock() {
  const [items, setItems] = useState<StockItem[]>([]);
  const [total, setTotal] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"tous" | StockType>("tous");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [itemToDelete, setItemToDelete] = useState<StockItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [itemToEdit, setItemToEdit] = useState<StockItem | null>(null);
  const [editForm, setEditForm] = useState({ quantity: "0", price: "" });
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");
  const requestId = useRef(0);

  const loadStock = useCallback(async (nextCategory: "tous" | StockType, nextQuery: string, offset: number) => {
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
      const response = await fetch(`/api/admin/stock?${params}`);
      const data = await response.json() as StockResponse;
      if (!response.ok) throw new Error(data.error ?? "Impossible de charger le stock.");
      if (currentRequest !== requestId.current) return;

      const nextItems = data.items ?? [];
      setItems((currentItems) => offset === 0 ? nextItems : [...currentItems, ...nextItems]);
      setTotal(data.total ?? nextItems.length);
    } catch (reason) {
      if (currentRequest !== requestId.current) return;
      setError(reason instanceof Error ? reason.message : "Impossible de charger le stock.");
      if (offset === 0) setItems([]);
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => void loadStock(category, query, 0), 0);
    return () => window.clearTimeout(timeout);
  }, [category, loadStock, query]);

  async function createItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setFormError("");
    setFormSuccess("");

    try {
      const quantity = Number(form.quantity);
      const priceCents = parsePriceToCents(form.price);
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > 1_000_000) {
        throw new Error("Saisis une quantité entière comprise entre 0 et 1 000 000.");
      }
      if (priceCents === null) {
        throw new Error("Saisis un prix valide, par exemple 9,90.");
      }

      const payload = form.type === "manga"
        ? {
          type: "manga",
          title: form.title,
          publisher: form.publisher,
          tome: Number(form.tome),
          quantity,
          priceCents,
        }
        : {
          type: "coque",
          brand: form.brand,
          model: form.model,
          quantity,
          priceCents,
        };

      const response = await fetch("/api/admin/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Impossible d’ajouter cet article.");

      setForm(initialForm);
      setFormSuccess("Article ajouté au stock.");
      await loadStock(category, query, 0);
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : "Impossible d’ajouter cet article.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem() {
    if (!itemToDelete || deleting) return;
    setDeleting(true);
    setDeleteError("");

    try {
      const response = await fetch("/api/admin/stock", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: itemToDelete.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Impossible de supprimer cet article.");

      setItems((currentItems) => currentItems.filter((item) => item.id !== itemToDelete.id));
      setTotal((currentTotal) => Math.max(0, currentTotal - 1));
      setItemToDelete(null);
    } catch (reason) {
      setDeleteError(reason instanceof Error ? reason.message : "Impossible de supprimer cet article.");
    } finally {
      setDeleting(false);
    }
  }

  function openEdit(item: StockItem) {
    setItemToEdit(item);
    setEditForm({
      quantity: String(item.quantity),
      price: item.priceCents > 0 ? (item.priceCents / 100).toFixed(2).replace(".", ",") : "",
    });
    setEditError("");
  }

  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!itemToEdit || savingEdit) return;

    setSavingEdit(true);
    setEditError("");

    try {
      const quantity = Number(editForm.quantity);
      const priceCents = parsePriceToCents(editForm.price);
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > 1_000_000) {
        throw new Error("Saisis une quantité entière comprise entre 0 et 1 000 000.");
      }
      if (priceCents === null) {
        throw new Error("Saisis un prix valide, par exemple 9,90.");
      }

      const response = await fetch("/api/admin/stock", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: itemToEdit.id, quantity, priceCents }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Impossible de modifier cet article.");

      setItems((currentItems) => currentItems.map((item) => item.id === itemToEdit.id
        ? {
          ...item,
          quantity,
          available: Math.max(0, quantity - item.reserved),
          priceCents,
        }
        : item));
      setItemToEdit(null);
    } catch (reason) {
      setEditError(reason instanceof Error ? reason.message : "Impossible de modifier cet article.");
    } finally {
      setSavingEdit(false);
    }
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(searchInput.trim());
  }

  const canLoadMore = items.length < total;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <section aria-labelledby="add-stock-title" className="mb-6 border border-[#222222] bg-[#111111] p-6">
        <h2 id="add-stock-title" className="mt-0 text-[13px] uppercase tracking-[.2em] text-[#FF66C4]">Ajouter un article au stock</h2>
        <form aria-labelledby="add-stock-title" onSubmit={createItem} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="stock-type" className="mb-1.5 block text-[11px] text-[#BFBFBF]">Catégorie *</label>
            <select
              id="stock-type"
              name="type"
              required
              value={form.type}
              onChange={(event) => setForm((current) => ({ ...current, type: event.target.value as StockType }))}
              className="min-h-[48px] w-full border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]"
            >
              <option value="manga">Manga</option>
              <option value="coque">Coque</option>
            </select>
          </div>

          {form.type === "manga" ? (
            <>
              <div>
                <label htmlFor="stock-title" className="mb-1.5 block text-[11px] text-[#BFBFBF]">Titre *</label>
                <input id="stock-title" name="title" required maxLength={191} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} className="min-h-[48px] w-full border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]" />
              </div>
              <div>
                <label htmlFor="stock-publisher" className="mb-1.5 block text-[11px] text-[#BFBFBF]">Éditeur / fournisseur *</label>
                <input id="stock-publisher" name="publisher" required maxLength={191} value={form.publisher} onChange={(event) => setForm((current) => ({ ...current, publisher: event.target.value }))} className="min-h-[48px] w-full border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]" />
              </div>
              <div>
                <label htmlFor="stock-tome" className="mb-1.5 block text-[11px] text-[#BFBFBF]">Tome *</label>
                <input id="stock-tome" name="tome" type="number" min={1} max={9999} required value={form.tome} onChange={(event) => setForm((current) => ({ ...current, tome: event.target.value }))} className="min-h-[48px] w-full border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]" />
              </div>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="stock-brand" className="mb-1.5 block text-[11px] text-[#BFBFBF]">Marque *</label>
                <input id="stock-brand" name="brand" required maxLength={191} value={form.brand} onChange={(event) => setForm((current) => ({ ...current, brand: event.target.value }))} className="min-h-[48px] w-full border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]" />
              </div>
              <div>
                <label htmlFor="stock-model" className="mb-1.5 block text-[11px] text-[#BFBFBF]">Modèle *</label>
                <input id="stock-model" name="model" required maxLength={191} value={form.model} onChange={(event) => setForm((current) => ({ ...current, model: event.target.value }))} className="min-h-[48px] w-full border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]" />
              </div>
            </>
          )}

          <div>
            <label htmlFor="stock-quantity" className="mb-1.5 block text-[11px] text-[#BFBFBF]">Quantité *</label>
            <input id="stock-quantity" name="quantity" type="number" min={0} max={1_000_000} required value={form.quantity} onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))} className="min-h-[48px] w-full border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]" />
          </div>
          <div>
            <label htmlFor="stock-price" className="mb-1.5 block text-[11px] text-[#BFBFBF]">Prix unitaire (€) *</label>
            <input id="stock-price" name="price" type="text" inputMode="decimal" autoComplete="off" required pattern="\d+([.,]\d{1,2})?" value={form.price} onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))} aria-describedby="stock-price-help" className="min-h-[48px] w-full border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]" />
            <p id="stock-price-help" className="m-0 mt-1.5 text-[11px] text-[#8B88A8]">Exemple : 9,90</p>
          </div>

          <div aria-live="polite" className="md:col-span-2">
            {formError ? <p role="alert" className="m-0 text-[#FF4444]">{formError}</p> : null}
            {formSuccess ? <p className="m-0 text-[#4FD080]">{formSuccess}</p> : null}
          </div>
          <button type="submit" disabled={saving} className={`inline-flex min-h-[48px] items-center justify-center gap-2 border-none px-5 font-extrabold uppercase tracking-[.1em] text-[#FFFFFF] md:col-span-2 ${saving ? "cursor-wait bg-[#1A1A1A]" : "cursor-pointer bg-[#80004E]"}`}>
            <Plus size={17} aria-hidden="true" /> {saving ? "Ajout…" : "Ajouter au stock"}
          </button>
        </form>
      </section>

      <section aria-labelledby="stock-list-title">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h2 id="stock-list-title" className="m-0 text-[13px] uppercase tracking-[.2em] text-[#FF66C4]">Stock ({total})</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div role="group" aria-label="Filtrer le stock" className="flex gap-2">
              {(["tous", "manga", "coque"] as const).map((item) => (
                <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={`min-h-[44px] cursor-pointer border px-3 text-[11px] font-bold uppercase ${category === item ? "border-[#FF66C4] text-[#FF66C4]" : "border-[#222222] text-[#BFBFBF]"}`}>
                  {item === "tous" ? "Tous" : item === "manga" ? "Mangas" : "Coques"}
                </button>
              ))}
            </div>
            <search>
              <form aria-label="Rechercher dans le stock" onSubmit={submitSearch} className="flex gap-2">
                <label htmlFor="stock-search" className="sr-only">Rechercher un article</label>
                <input id="stock-search" name="q" type="search" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Titre, modèle, ID…" className="min-h-[44px] border border-[#222222] bg-[#111111] px-3 text-[#FFFFFF]" />
                <button type="submit" className="min-h-[44px] cursor-pointer border border-[#222222] bg-[#1A1A1A] px-4 text-[#FFFFFF]">Rechercher</button>
              </form>
            </search>
          </div>
        </div>

        <div aria-live="polite" className="mb-4 min-h-[20px] text-[12px] text-[#BFBFBF]">
          {loading ? "Chargement du stock…" : error ? null : `${items.length} article${items.length > 1 ? "s" : ""} affiché${items.length > 1 ? "s" : ""} sur ${total}`}
        </div>

        {error ? (
          <div role="alert" className="mb-4 border border-[#FF4444] bg-[#2A1015] p-4 text-[#FFB4B4]">
            {error}{" "}
            <button type="button" onClick={() => void loadStock(category, query, 0)} className="cursor-pointer border-none bg-transparent p-0 font-bold text-[#FFFFFF] underline">Réessayer</button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {items.map((item) => (
            <article key={item.id} className="flex items-start justify-between gap-3 border border-[#222222] bg-[#111111] p-4">
              <div className="min-w-0">
                <p className="m-0 mb-1 text-[10px] font-extrabold uppercase tracking-[.15em] text-[#FF66C4]">{item.type === "manga" ? "Manga" : "Coque"}</p>
                <h3 className="m-0 mb-1 text-[15px] text-[#FFFFFF]">{item.name}</h3>
                <p className="m-0 mb-2 text-[12px] text-[#BFBFBF]">{item.details} · {item.available} disponible{item.available > 1 ? "s" : ""}{item.reserved > 0 ? ` · ${item.reserved} réservé${item.reserved > 1 ? "s" : ""}` : ""}</p>
                <strong className="text-[15px] text-[#F0C040]">{item.priceCents > 0 ? formatPrice(item.priceCents) : "Prix à définir"}</strong>
              </div>
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={() => openEdit(item)} aria-label={`Modifier le stock et le prix de ${item.name}`} className="inline-flex h-11 w-11 cursor-pointer items-center justify-center border border-[#222222] bg-[#1A1A1A] text-[#FFFFFF]">
                  <Pencil size={17} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => { setItemToDelete(item); setDeleteError(""); }} aria-label={`Supprimer ${item.name} du stock`} className="inline-flex h-11 w-11 cursor-pointer items-center justify-center border border-[#FF4444] bg-[#3A0000] text-[#FFFFFF]">
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>

        {!loading && items.length === 0 && !error ? <p className="border border-[#222222] bg-[#111111] p-6 text-[#BFBFBF]">Aucun article ne correspond à cette recherche.</p> : null}

        {!loading && canLoadMore ? (
          <div className="mt-5 text-center">
            <button type="button" disabled={loadingMore} onClick={() => void loadStock(category, query, items.length)} className="min-h-[48px] cursor-pointer border border-[#FF66C4] bg-transparent px-6 text-[11px] font-extrabold uppercase tracking-[.12em] text-[#FF66C4] disabled:cursor-wait disabled:opacity-60">
              {loadingMore ? "Chargement…" : "Afficher plus"}
            </button>
          </div>
        ) : null}
      </section>

      <LowStockSection />

      {itemToEdit ? (
        <dialog open aria-labelledby="edit-stock-title" className="w-[calc(100%_-_32px)] max-w-[440px] border border-[#222222] bg-[#111111] p-6 text-[#FFFFFF]" onClose={() => { if (!savingEdit) setItemToEdit(null); }}>
          <h2 id="edit-stock-title" className="mt-0 text-[17px] text-[#FF66C4]">Modifier {itemToEdit.name}</h2>
          <form aria-labelledby="edit-stock-title" onSubmit={saveEdit} className="mt-5 grid gap-4">
            <div>
              <label htmlFor="edit-stock-quantity" className="mb-1.5 block text-[11px] text-[#BFBFBF]">Quantité *</label>
              <input id="edit-stock-quantity" name="quantity" type="number" min={0} max={1_000_000} required value={editForm.quantity} onChange={(event) => setEditForm((current) => ({ ...current, quantity: event.target.value }))} className="min-h-[48px] w-full border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]" />
            </div>
            <div>
              <label htmlFor="edit-stock-price" className="mb-1.5 block text-[11px] text-[#BFBFBF]">Prix unitaire (€) *</label>
              <input id="edit-stock-price" name="price" type="text" inputMode="decimal" autoComplete="off" required pattern="\d+([.,]\d{1,2})?" value={editForm.price} onChange={(event) => setEditForm((current) => ({ ...current, price: event.target.value }))} className="min-h-[48px] w-full border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]" />
            </div>
            {editError ? <p role="alert" className="m-0 text-[#FF4444]">{editError}</p> : null}
            <div className="flex justify-end gap-2.5">
              <button type="button" disabled={savingEdit} onClick={() => setItemToEdit(null)} className="min-h-[44px] cursor-pointer border-none bg-[#1A1A1A] px-4 text-[#FFFFFF]">Annuler</button>
              <button type="submit" disabled={savingEdit} className={`min-h-[44px] border-none bg-[#80004E] px-4 text-[#FFFFFF] ${savingEdit ? "cursor-wait" : "cursor-pointer"}`}>{savingEdit ? "Enregistrement…" : "Enregistrer"}</button>
            </div>
          </form>
        </dialog>
      ) : null}

      {itemToDelete ? (
        <dialog open aria-labelledby="delete-stock-title" className="w-[calc(100%_-_32px)] max-w-[440px] border border-[#222222] bg-[#111111] p-6 text-[#FFFFFF]" onClose={() => { if (!deleting) setItemToDelete(null); }}>
          <h2 id="delete-stock-title" className="mt-0 text-[17px] text-[#FF66C4]">Supprimer cet article ?</h2>
          <p className="leading-[1.6]"><strong>{itemToDelete.name}</strong> sera retiré du stock et de la boutique. Cette action est définitive.</p>
          {deleteError ? <p role="alert" className="text-[#FF4444]">{deleteError}</p> : null}
          <div className="mt-5 flex justify-end gap-2.5">
            <button type="button" disabled={deleting} onClick={() => setItemToDelete(null)} className="min-h-[44px] cursor-pointer border-none bg-[#1A1A1A] px-4 text-[#FFFFFF]">Annuler</button>
            <button type="button" disabled={deleting} onClick={deleteItem} className={`min-h-[44px] border-none bg-[#7A0000] px-4 text-[#FFFFFF] ${deleting ? "cursor-wait" : "cursor-pointer"}`}>{deleting ? "Suppression…" : "Supprimer"}</button>
          </div>
        </dialog>
      ) : null}
    </motion.div>
  );
}