"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ShoppingBag, Plus, Check, ArrowRight, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/footer";
import { COLORS } from "@/constants";
import { HalftonePattern } from "@/components/ui/elements/HalftonePattern";
import {
  formatPrice,
  PRODUCT_CATEGORIES,
  PRODUCTS,
  type Product,
} from "@/lib/catalog";

const FILTERS = ["Tout", ...PRODUCT_CATEGORIES] as const;
type Filter = (typeof FILTERS)[number];

export default function BoutiquePage() {
  const [filter, setFilter] = useState<Filter>("Tout");
  const [cartCount, setCartCount] = useState(0);
  const [adding, setAdding] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const products = useMemo(
    () => PRODUCTS.filter((product) => filter === "Tout" || product.category === filter),
    [filter],
  );

  async function addToCart(product: Product) {
    setAdding(product.id);
    setNotice("");
    try {
      const response = await fetch("/api/panier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          quantite: 1,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setNotice(data.error ?? "Impossible d’ajouter cet article au panier.");
        return;
      }
      setCartCount((currentCount) => typeof data.count === "number" ? data.count : currentCount + 1);
      setAdded(product.id);
      window.setTimeout(() => setAdded(null), 1800);
    } catch {
      setNotice("Une erreur est survenue. Réessaie dans un instant.");
    } finally {
      setAdding(null);
    }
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
            <p style={{ color: COLORS.accent, fontSize: 11, letterSpacing: ".4em", textTransform: "uppercase", fontWeight: 800, margin: "0 0 20px" }}>— La boutique</p>
            <h1 style={{ maxWidth: 720, margin: 0, fontSize: "clamp(52px, 9vw, 116px)", lineHeight: .88, fontWeight: 900, letterSpacing: "-.055em", textTransform: "uppercase" }}>Emporte<br /><span style={{ color: "transparent", WebkitTextStroke: `2px ${COLORS.white}` }}>l’univers.</span></h1>
            <p style={{ maxWidth: 450, color: COLORS.muted, margin: "28px 0 34px", fontSize: 16, lineHeight: 1.7 }}>Coques, figurines et petits trésors choisis pour prolonger l’expérience Le Shoto chez toi.</p>
            <Link href="#produits" style={{ display: "inline-flex", alignItems: "center", gap: 10, background: COLORS.accent, color: COLORS.white, padding: "15px 22px", textDecoration: "none", fontSize: 12, letterSpacing: ".14em", fontWeight: 800, textTransform: "uppercase" }}>Voir la sélection <ArrowRight size={16} /></Link>
          </motion.div>
        </section>

        <section id="produits" style={{ padding: "72px 24px 100px", borderTop: `1px solid ${COLORS.border}` }}>
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
            <div className="flex flex-col gap-7 md:flex-row md:items-end md:justify-between" style={{ marginBottom: 40 }}>
              <div>
                <p style={{ color: COLORS.accent, fontSize: 11, letterSpacing: ".35em", textTransform: "uppercase", fontWeight: 800, margin: "0 0 10px" }}>— Choisis ton camp</p>
                <h2 style={{ margin: 0, fontSize: "clamp(32px, 5vw, 56px)", lineHeight: .95, letterSpacing: "-.035em", textTransform: "uppercase", fontWeight: 900 }}>La sélection du moment.</h2>
              </div>
              <Link href="/panier" style={{ display: "inline-flex", alignItems: "center", gap: 9, color: COLORS.white, textDecoration: "none", border: `1px solid ${COLORS.border}`, padding: "12px 16px", fontSize: 12, letterSpacing: ".1em", textTransform: "uppercase", fontWeight: 700 }}><ShoppingBag size={16} /> Panier{cartCount > 0 ? ` · ${cartCount}` : ""}</Link>
            </div>

            <div role="group" aria-label="Filtrer les produits par catégorie" className="flex flex-wrap gap-2" style={{ marginBottom: 32 }}>
              {FILTERS.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} style={{ cursor: "pointer", background: filter === item ? COLORS.accent : "transparent", border: `1px solid ${filter === item ? COLORS.accent : COLORS.border}`, color: filter === item ? COLORS.white : COLORS.muted, padding: "10px 15px", font: "inherit", fontSize: 11, fontWeight: 800, letterSpacing: ".12em", textTransform: "uppercase" }}>{item}</button>)}
            </div>

            <AnimatePresence mode="wait">
              <motion.div key={filter} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .25 }} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product, index) => <motion.article key={product.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .05 }} whileHover={{ y: -4 }} style={{ background: COLORS.deepInk, border: `1px solid ${COLORS.border}`, minHeight: 330, display: "flex", flexDirection: "column", padding: 24 }}>
                  <div style={{ height: 118, display: "flex", alignItems: "center", justifyContent: "center", background: `linear-gradient(135deg, ${COLORS.panel}, ${COLORS.black})`, marginBottom: 22, fontSize: 58 }}>{product.emoji}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start" }}><div><p style={{ color: COLORS.accent, fontSize: 10, fontWeight: 800, letterSpacing: ".2em", textTransform: "uppercase", margin: "0 0 7px" }}>{product.category}</p><h3 style={{ color: COLORS.white, margin: 0, fontSize: 20, lineHeight: 1.05, fontWeight: 850 }}>{product.name}</h3></div><span style={{ color: COLORS.gold, fontWeight: 900, whiteSpace: "nowrap" }}>{formatPrice(product.priceCents)}</span></div>
                  <p style={{ color: COLORS.muted, fontSize: 13, lineHeight: 1.55, margin: "12px 0 18px" }}>{product.description}</p>
                  {product.customizable && <p style={{ display: "flex", alignItems: "center", gap: 5, color: "#C58CFF", margin: "0 0 16px", fontSize: 11 }}><Sparkles size={13} /> Personnalisable en boutique</p>}
                  <button type="button" aria-label={added === product.id ? `${product.name} ajouté au panier` : `Ajouter ${product.name} au panier`} disabled={adding === product.id} onClick={() => addToCart(product)} style={{ marginTop: "auto", width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, cursor: adding === product.id ? "wait" : "pointer", background: added === product.id ? "#4FD080" : COLORS.panel, color: COLORS.white, border: `1px solid ${added === product.id ? "#4FD080" : COLORS.border}`, padding: "12px", font: "inherit", fontSize: 11, fontWeight: 800, letterSpacing: ".13em", textTransform: "uppercase" }}>{added === product.id ? <><Check size={16} aria-hidden="true" /> Ajouté</> : <><Plus size={16} aria-hidden="true" /> {adding === product.id ? "Ajout…" : "Ajouter au panier"}</>}</button>
                </motion.article>)}
              </motion.div>
            </AnimatePresence>
            <div aria-live="polite" aria-atomic="true">
              <AnimatePresence>{notice && <motion.p role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ color: "#FF7A7A", margin: "22px 0 0", fontSize: 13 }}>{notice} <Link href="/login" style={{ color: COLORS.white }}>Se connecter</Link></motion.p>}</AnimatePresence>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
