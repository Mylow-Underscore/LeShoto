"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ShoppingBag } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/footer";
import { CatalogGrid } from "@/components/boutique/CatalogGrid";
import { MangaVolumesModal } from "@/components/boutique/MangaVolumesModal";
import { COLORS } from "@/constants";
import { HalftonePattern } from "@/components/ui/elements/HalftonePattern";
import type { BoutiqueCatalogItem } from "@/types/boutique";

export default function BoutiquePage() {
  const [cartCount, setCartCount] = useState(0);
  const [adding, setAdding] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [volumeModalItem, setVolumeModalItem] = useState<BoutiqueCatalogItem | null>(null);

  async function addToCart(item: BoutiqueCatalogItem) {
    setAdding(item.id);
    setNotice("");
    try {
      const response = await fetch("/api/panier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: item.id,
          quantite: 1,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setNotice(data.error ?? "Impossible d’ajouter cet article au panier.");
        return;
      }
      setCartCount((currentCount) => typeof data.count === "number" ? data.count : currentCount + 1);
      setAdded(item.id);
      window.setTimeout(() => setAdded(null), 1800);
    } catch {
      setNotice("Une erreur est survenue. Réessaie dans un instant.");
    } finally {
      setAdding(null);
    }
  }

  // Ajoute plusieurs tomes d'une même série ; résout l'erreur à afficher ou null si tout est passé.
  async function addVolumes(items: BoutiqueCatalogItem[]): Promise<string | null> {
    setNotice("");
    for (const item of items) {
      try {
        const response = await fetch("/api/panier", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: item.id, quantite: 1 }),
        });
        const data = await response.json();
        if (!response.ok) return data.error ?? "Impossible d'ajouter ces tomes au panier.";
        if (typeof data.count === "number") setCartCount(data.count);
      } catch {
        return "Une erreur est survenue. Réessaie dans un instant.";
      }
    }
    return null;
  }

  return (
    <div style={{ minHeight: "100vh", background: COLORS.black, color: COLORS.white, fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
      <Navbar />
      <main>
        <section style={{ minHeight: "min(620px, 82vh)", padding: "160px 24px 80px", position: "relative", overflow: "hidden", display: "flex", alignItems: "center" }}>
          <HalftonePattern />
          <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 58% 65% at 82% 42%, rgba(255,102,196,.2), transparent 70%)", pointerEvents: "none" }} />
          <div style={{ position: "absolute", right: "4vw", top: "50%", transform: "translateY(-50%)", fontSize: "clamp(130px, 24vw, 380px)", lineHeight: 1, fontWeight: 900, color: "transparent", WebkitTextStroke: `1px ${COLORS.accent}`, opacity: .14, userSelect: "none" }}>SHOP</div>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65, ease: [0.22, 1, 0.36, 1] }} style={{ position: "relative", maxWidth: 1200, width: "100%", margin: "0 auto" }}>
            <p style={{ color: COLORS.accent, fontSize: 11, letterSpacing: ".4em", textTransform: "none", fontWeight: 800, margin: "0 0 20px" }}>La boutique</p>
            <h1 style={{ maxWidth: 720, margin: 0, fontSize: "clamp(52px, 9vw, 116px)", lineHeight: .88, fontWeight: 900, letterSpacing: "-.055em", textTransform: "uppercase" }}>Emporte<br /><span style={{ color: "transparent", WebkitTextStroke: `2px ${COLORS.white}` }}>l’univers.</span></h1>
            <p style={{ maxWidth: 450, color: COLORS.muted, margin: "28px 0 34px", fontSize: 16, lineHeight: 1.7 }}>Coques, figurines et petits trésors choisis pour prolonger l’expérience Le Shoto chez toi.</p>
          </motion.div>
        </section>

        <section id="produits" style={{ padding: "72px 24px 100px", borderTop: `1px solid ${COLORS.border}` }}>
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
            <div className="flex flex-col gap-7 md:flex-row md:items-end md:justify-between" style={{ marginBottom: 40 }}>
              <div>
                <p style={{ color: COLORS.accent, fontSize: 11, letterSpacing: ".35em", textTransform: "none", fontWeight: 800, margin: "0 0 10px" }}>Choisis ton camp</p>
                <h2 style={{ margin: 0, fontSize: "clamp(32px, 5vw, 56px)", lineHeight: .95, letterSpacing: "-.035em", textTransform: "uppercase", fontWeight: 900 }}>La sélection du moment.</h2>
              </div>
              <Link href="/panier" style={{ display: "inline-flex", alignItems: "center", gap: 9, color: COLORS.white, textDecoration: "none", border: `1px solid ${COLORS.border}`, padding: "12px 16px", fontSize: 12, letterSpacing: ".1em", textTransform: "uppercase", fontWeight: 700 }}><ShoppingBag size={16} /> Panier{cartCount > 0 ? ` · ${cartCount}` : ""}</Link>
            </div>

            <CatalogGrid
              adding={adding}
              added={added}
              onAdd={addToCart}
              onOpenVolumes={(item) => setVolumeModalItem(item)}
            />
            <div aria-live="polite" aria-atomic="true">
              <AnimatePresence>{notice && <motion.p role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ color: "#FF7A7A", margin: "22px 0 0", fontSize: 13 }}>{notice} <Link href="/login" style={{ color: COLORS.white }}>Se connecter</Link></motion.p>}</AnimatePresence>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <AnimatePresence>
        {volumeModalItem ? (
          <MangaVolumesModal
            key="manga-volumes"
            item={volumeModalItem}
            onClose={() => setVolumeModalItem(null)}
            onAdd={addVolumes}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
