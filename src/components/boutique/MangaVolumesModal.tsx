"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Check, X } from "lucide-react";
import { formatPrice } from "@/lib/catalog";
import { CatalogImage } from "@/components/boutique/CatalogImage";
import type { BoutiqueCatalogItem } from "@/types/boutique";

type MangaVolumesModalProps = {
  /** Carte manga représentative (premier tome) dont on ouvre la sélection. */
  item: BoutiqueCatalogItem;
  onClose: () => void;
  /** Ajoute les tomes sélectionnés au panier ; résout l'erreur à afficher ou null si succès. */
  onAdd: (items: BoutiqueCatalogItem[]) => Promise<string | null>;
};

type VolumesResponse = { volumes?: BoutiqueCatalogItem[]; error?: string };

function tomeNumber(volume: BoutiqueCatalogItem): string {
  return volume.id.split(":").at(-1) ?? "";
}

export function MangaVolumesModal({ item, onClose, onAdd }: MangaVolumesModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [volumes, setVolumes] = useState<BoutiqueCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const [added, setAdded] = useState(false);

  // Chargement des tomes de la série.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError("");
      try {
        const response = await fetch(`/api/boutique/volumes?id=${encodeURIComponent(item.id)}`);
        const data = await response.json() as VolumesResponse;
        if (!response.ok) throw new Error(data.error ?? "Impossible de charger les tomes.");
        if (cancelled) return;
        setVolumes(data.volumes ?? []);
      } catch (reason) {
        if (!cancelled) setLoadError(reason instanceof Error ? reason.message : "Impossible de charger les tomes.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [item.id]);

  // Échap pour fermer, focus initial dans le panneau, verrou du scroll de l'arrière-plan.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const selectedVolumes = volumes.filter((volume) => selected.has(volume.id));
  const title = item.seriesTitle ?? item.name;

  async function handleAdd() {
    if (selectedVolumes.length === 0 || adding || added) return;
    setAdding(true);
    setAddError("");
    const error = await onAdd(selectedVolumes);
    setAdding(false);
    if (error) {
      setAddError(error);
      return;
    }
    setAdded(true);
    window.setTimeout(onClose, 900);
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0A0F]/80 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2, ease: "easeIn" } }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      onClick={onClose}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Choisir les tomes de ${title}`}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-[720px] flex-col border border-[#2A2A40] bg-[#12121A] p-5 text-[#F5F0FF] shadow-[0_24px_80px_-24px_#000000] outline-none sm:p-6"
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12, transition: { duration: 0.2, ease: "easeIn" } }}
        transition={{ duration: 0.28, ease: "easeOut" }}
      >
        <div className="mb-4 flex shrink-0 items-center justify-between gap-4">
          <h2 className="m-0 text-[18px] font-bold text-[#FF66C4]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer la fenêtre" className="cursor-pointer border-none bg-transparent text-[#F5F0FF] transition-colors hover:text-[#FF66C4]"><X size={20} aria-hidden="true" /></button>
        </div>

        {loading ? (
          <p className="m-0 py-12 text-center text-[13px] text-[#8B88A8]">Chargement des tomes…</p>
        ) : loadError ? (
          <p role="alert" className="m-0 py-12 text-center text-[13px] text-[#FF7A7A]">{loadError}</p>
        ) : volumes.length === 0 ? (
          <p className="m-0 py-12 text-center text-[13px] text-[#8B88A8]">Aucun tome disponible pour cette série.</p>
        ) : (
          <>
            <div className="shoto-scroll min-h-0 flex-1 overflow-y-auto pr-1">
              <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 md:grid-cols-4">
                {volumes.map((volume) => {
                  const isSelected = selected.has(volume.id);
                  const outOfStock = !volume.available;
                  return (
                    <li key={volume.id}>
                      <button
                        type="button"
                        disabled={outOfStock}
                        aria-pressed={isSelected}
                        aria-label={`${volume.name}${outOfStock ? " — rupture de stock" : ""}`}
                        onClick={() => toggle(volume.id)}
                        className={`flex w-full cursor-pointer flex-col gap-1.5 border p-2 text-left transition-all duration-200 ease-out ${
                          isSelected
                            ? "border-[#FF66C4] bg-[#1A1A26] shadow-[0_0_0_1px_#FF66C4,0_10px_28px_-14px_#FF66C4]"
                            : "border-[#2A2A40] bg-[#0A0A0F]"
                        } ${outOfStock ? "cursor-not-allowed opacity-40" : "hover:-translate-y-1 hover:border-[#FF66C4]/70 hover:shadow-[0_12px_30px_-16px_#FF66C4]"}`}
                      >
                        <span className="relative block aspect-[3/4] overflow-hidden bg-[#1A1A26]">
                          <CatalogImage item={volume} />
                          {isSelected ? (
                            <motion.span
                              initial={{ scale: 0, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ type: "spring", stiffness: 500, damping: 22 }}
                              className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#FF66C4] text-[#0A0A0F]"
                            >
                              <Check size={15} aria-hidden="true" />
                            </motion.span>
                          ) : null}
                          {outOfStock ? (
                            <span className="absolute inset-x-0 bottom-0 bg-[#0A0A0F]/80 py-1 text-center text-[10px] font-bold uppercase tracking-[0.1em] text-[#FF7A7A]">Rupture</span>
                          ) : null}
                        </span>
                        <span className="text-[12px] font-bold text-[#F5F0FF]">Tome {tomeNumber(volume)}</span>
                        <span className="text-[11px] text-[#F0C040]">{volume.priceCents > 0 ? formatPrice(volume.priceCents) : "Prix à définir"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#2A2A40] pt-4">
              <span className="text-[13px] text-[#8B88A8]">
                {selectedVolumes.length > 0
                  ? `${selectedVolumes.length} tome${selectedVolumes.length > 1 ? "s" : ""} sélectionné${selectedVolumes.length > 1 ? "s" : ""}`
                  : "Sélectionne au moins un tome"}
              </span>
              <div className="flex items-center gap-3">
                {addError ? <span role="alert" className="text-[12px] text-[#FF7A7A]">{addError}</span> : null}
                {added ? <span className="text-[12px] font-bold text-[#4FD080]">Ajouté au panier !</span> : null}
                <button
                  type="button"
                  disabled={selectedVolumes.length === 0 || adding || added}
                  onClick={handleAdd}
                  className="min-h-[44px] cursor-pointer border border-[#FF66C4] bg-[#FF66C4] px-5 text-[12px] font-extrabold uppercase tracking-[0.1em] text-[#0A0A0F] transition-all duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {adding ? "Ajout…" : "Ajouter au panier"}
                </button>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}