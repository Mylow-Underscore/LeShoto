"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/catalog";
import { parseEuroAmountToCents } from "@/lib/loyalty";
import type { PanierItemDTO } from "@/types/api";

const C = {
  black: "#000000",
  rose: "#FF66C4",
  bordeaux: "#80004E",
  gris: "#BFBFBF",
  blanc: "#FFFFFF",
  grisDark: "#111111",
  grisMid: "#1A1A1A",
  border: "#222222",
  success: "#4FD080",
  error: "#FF4444",
};

interface PanierResponse {
  items?: PanierItemDTO[];
  error?: string;
}

interface OrderResponse {
  commandeId?: number;
  total?: number;
  totalFormate?: string;
  error?: string;
}

function getUnitPriceCents(item: PanierItemDTO): number {
  return parseEuroAmountToCents(item.prix) ?? 0;
}

export default function PanierPage() {
  const [items, setItems] = useState<PanierItemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<string | null>(null);
  const [noteGlobale, setNoteGlobale] = useState("");
  const [livraison, setLivraison] = useState(false);
  const [adresseLivraison, setAdresseLivraison] = useState("");
  const [ordering, setOrdering] = useState(false);
  const [ordered, setOrdered] = useState<{ id: number; total: string } | null>(null);
  const [error, setError] = useState("");
  const removingRef = useRef<string | null>(null);
  const orderingRef = useRef(false);
  const router = useRouter();

  const fetchPanier = useCallback(async () => {
    try {
      const response = await fetch("/api/panier");
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data = (await response.json().catch(() => null)) as PanierResponse | null;
      if (!response.ok) {
        setError(data?.error ?? "Impossible de charger ton panier.");
        return;
      }
      setItems(data?.items ?? []);
    } catch {
      setError("Impossible de contacter le serveur. Vérifie ta connexion puis recharge le panier.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void fetchPanier(), 0);
    return () => window.clearTimeout(timeout);
  }, [fetchPanier]);

  const reloadPanier = () => {
    if (busy) return;
    setLoading(true);
    setError("");
    void fetchPanier();
  };

  const removeItem = async (id: string) => {
    if (removingRef.current || orderingRef.current) return;
    removingRef.current = id;
    setRemoving(id);
    setError("");

    try {
      const response = await fetch("/api/panier", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "Impossible de retirer cet article. Il est toujours dans ton panier.");
        return;
      }
      setItems((currentItems) => currentItems.filter((item) => item.id !== id));
    } catch {
      setError("La suppression a échoué. L’article est toujours dans ton panier ; réessaie.");
    } finally {
      removingRef.current = null;
      setRemoving(null);
    }
  };

  const handleOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (orderingRef.current || removingRef.current || items.length === 0) return;

    orderingRef.current = true;
    setOrdering(true);
    setError("");
    try {
      const response = await fetch("/api/commandes/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteGlobale, adresseLivraison: livraison ? adresseLivraison.trim() : "" }),
      });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data = (await response.json().catch(() => null)) as OrderResponse | null;
      if (!response.ok) {
        setError(data?.error ?? "La commande n’a pas pu être créée. Ton panier est conservé.");
        return;
      }
      const commandeId = data?.commandeId;
      if (typeof commandeId !== "number" || !Number.isInteger(commandeId)) {
        setError("La réponse du serveur est invalide. Recharge ton panier avant de réessayer.");
        return;
      }

      let total: string;
      if (typeof data?.totalFormate === "string" && data.totalFormate.trim()) {
        total = data.totalFormate;
      } else if (typeof data?.total === "number" && Number.isSafeInteger(data.total) && data.total >= 0) {
        total = formatPrice(data.total);
      } else {
        setError("Le total reçu est invalide. Recharge ton panier avant de réessayer.");
        return;
      }
      setOrdered({ id: commandeId, total });
      setItems([]);
      setLivraison(false);
      setAdresseLivraison("");
    } catch {
      setError("La connexion a été interrompue. Ton panier affiché est conservé ; tu peux réessayer sans créer de doublon.");
    } finally {
      orderingRef.current = false;
      setOrdering(false);
    }
  };

  const totalCents = items.reduce((total, item) => total + getUnitPriceCents(item) * item.quantite, 0);
  const busy = ordering || removing !== null;

  if (loading) {
    return (
      <div role="status" aria-live="polite" style={{ minHeight: "100vh", background: C.black, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
        <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.2 }} style={{ color: C.gris, fontSize: 13, letterSpacing: "0.3em", textTransform: "uppercase" }}>Chargement…</motion.div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: C.black, fontFamily: "'Helvetica Neue', Arial, sans-serif", color: C.blanc }}>
      <nav aria-label="Navigation du panier" style={{ position: "sticky", top: 0, zIndex: 100, background: "rgba(0,0,0,0.92)", backdropFilter: "blur(12px)", borderBottom: `1px solid ${C.border}`, padding: "0 clamp(16px, 4vw, 32px)", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <Link href="/" style={{ textDecoration: "none", fontWeight: 900, fontSize: 18, color: C.blanc, letterSpacing: "0.05em", whiteSpace: "nowrap" }}>
          THE SHOTO<span style={{ color: C.rose }}>.</span>
        </Link>
        <div style={{ display: "flex", gap: "clamp(12px, 3vw, 20px)", alignItems: "center" }}>
          <Link href="/boutique" style={{ color: C.gris, textDecoration: "none", fontSize: 12, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}>Boutique</Link>
          <Link href="/compte" style={{ color: C.gris, textDecoration: "none", fontSize: 12, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", whiteSpace: "nowrap" }}>Mon compte</Link>
        </div>
      </nav>

      <main style={{ maxWidth: 900, margin: "0 auto", padding: "clamp(32px, 6vw, 60px) clamp(16px, 4vw, 32px)" }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <p style={{ color: C.rose, fontSize: 11, letterSpacing: "0.4em", textTransform: "none", fontWeight: 700, margin: "0 0 8px" }}>Mon panier</p>
          <h1 style={{ fontSize: "clamp(28px, 5vw, 56px)", fontWeight: 900, textTransform: "uppercase", letterSpacing: "-0.03em", lineHeight: 1, margin: "0 0 32px" }}>
            {ordered ? "Commande confirmée" : items.length === 0 ? "Panier vide" : `${items.length} article${items.length > 1 ? "s" : ""}`}
          </h1>
        </motion.div>

        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {ordering ? "Création de la commande en cours" : removing ? "Suppression de l’article en cours" : ordered ? `Commande ${ordered.id} créée` : ""}
        </div>

        {error && !ordered && (
          <div role="alert" style={{ color: C.error, background: `${C.error}12`, border: `1px solid ${C.error}40`, padding: 14, marginBottom: 24, fontSize: 13, lineHeight: 1.5 }}>
            <p style={{ margin: "0 0 10px" }}>{error}</p>
            <button type="button" disabled={busy} onClick={reloadPanier} style={{ background: "transparent", color: C.blanc, border: `1px solid ${C.border}`, padding: "8px 12px", font: "inherit", fontWeight: 700, cursor: busy ? "wait" : "pointer" }}>Recharger le panier</button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {ordered ? (
            <motion.section key="success" aria-live="polite" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} style={{ textAlign: "center", padding: "clamp(40px, 8vw, 80px) 0" }}>
              <motion.div aria-hidden="true" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200 }} style={{ fontSize: 64, marginBottom: 24, color: C.success }}>✓</motion.div>
              <h2 style={{ fontWeight: 900, fontSize: 28, textTransform: "uppercase", letterSpacing: "-0.02em", margin: "0 0 12px" }}>Commande #{ordered.id} passée !</h2>
              <p style={{ color: C.gris, fontSize: 15, lineHeight: 1.7, margin: "0 0 12px" }}>Total : <strong style={{ color: C.rose }}>{ordered.total}</strong></p>
              <p style={{ color: C.gris, fontSize: 14, lineHeight: 1.7, margin: "0 0 32px" }}>
                Un email de confirmation avec le lien de paiement t&apos;a été envoyé.<br />
                Tu peux aussi payer directement depuis ton espace client.
              </p>
              <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                <Link href="/compte" style={{ background: C.bordeaux, color: C.blanc, textDecoration: "none", padding: "14px 28px", fontSize: 12, fontWeight: 800, letterSpacing: "0.15em", textTransform: "uppercase" }}>Mon compte →</Link>
                <Link href="/boutique" style={{ border: `1px solid ${C.border}`, color: C.blanc, textDecoration: "none", padding: "14px 28px", fontSize: 12, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase" }}>Continuer mes achats</Link>
              </div>
            </motion.section>
          ) : items.length === 0 ? (
            <motion.section key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: "center", padding: "clamp(40px, 8vw, 80px) 0" }}>
              <div aria-hidden="true" style={{ fontSize: 56, marginBottom: 20 }}>🛒</div>
              <p style={{ color: C.gris, fontSize: 15, margin: "0 0 28px" }}>Ton panier est vide. Explore la boutique !</p>
              <Link href="/boutique" style={{ display: "inline-block", background: C.bordeaux, color: C.blanc, textDecoration: "none", padding: "12px 24px", fontSize: 12, fontWeight: 800, letterSpacing: "0.15em", textTransform: "uppercase" }}>Découvrir la boutique</Link>
            </motion.section>
          ) : (
            <motion.form key="items" aria-busy={ordering} onSubmit={(event) => void handleOrder(event)} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px]" style={{ gap: 32, alignItems: "start" }}>
                <div style={{ minWidth: 0 }}>
                  <AnimatePresence>
                    {items.map((item, index) => (
                      <motion.article
                        key={item.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20, height: 0, marginBottom: 0 }}
                        transition={{ delay: index * 0.04, duration: 0.3 }}
                        className="flex flex-col gap-4 sm:flex-row"
                        style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "20px clamp(16px, 3vw, 24px)", marginBottom: 12 }}
                      >
                        <div aria-hidden="true" style={{ width: 48, height: 48, background: C.grisMid, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}>
                          {item.categorie === "Cafés" || item.categorie === "Thés" || item.categorie === "Granités & Glacés" ? "☕" : item.categorie === "Figurines" ? "🗿" : item.personnalise ? "🎨" : "📱"}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ color: C.rose, fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", margin: "0 0 3px", fontWeight: 600 }}>{item.categorie}</p>
                          <h2 style={{ color: C.blanc, fontWeight: 700, fontSize: 15, margin: "0 0 2px", overflowWrap: "anywhere" }}>{item.produit}</h2>
                          {item.modele && <p style={{ color: C.gris, fontSize: 12, margin: "0 0 2px" }}>{item.modele}</p>}
                          {item.personnalise && <p style={{ color: "#5B8EFF", fontSize: 11, margin: "0 0 2px" }}>✦ Personnalisé</p>}
                          {item.noteClient && <p style={{ color: C.gris, fontSize: 12, fontStyle: "italic", margin: "4px 0 0" }}>« {item.noteClient} »</p>}
                        </div>
                        <div className="flex flex-row items-center justify-between gap-4 sm:flex-col sm:items-end">
                          <div className="flex items-baseline gap-2 sm:flex-col sm:items-end sm:gap-1">
                            <p style={{ color: C.rose, fontWeight: 900, fontSize: 16, margin: 0 }}>{item.prix}</p>
                            <p style={{ color: C.gris, fontSize: 11, margin: 0 }}>×{item.quantite}</p>
                          </div>
                          <motion.button
                            type="button"
                            aria-label={`Retirer ${item.produit} du panier`}
                            onClick={() => void removeItem(item.id)}
                            disabled={busy}
                            whileTap={!busy ? { scale: 0.9 } : {}}
                            style={{ background: "none", border: "none", cursor: busy ? "wait" : "pointer", color: busy ? "#777" : C.error, fontSize: 11, fontFamily: "inherit", padding: "6px 0", letterSpacing: "0.1em", textTransform: "uppercase" }}
                          >
                            {removing === item.id ? "Suppression…" : "Retirer"}
                          </motion.button>
                        </div>
                      </motion.article>
                    ))}
                  </AnimatePresence>

                  <div style={{ marginTop: 24 }}>
                    <label htmlFor="note-commande" style={{ fontSize: 10, letterSpacing: "0.25em", textTransform: "uppercase", color: C.gris, display: "block", marginBottom: 8 }}>Note pour la commande (optionnel)</label>
                    <textarea
                      id="note-commande"
                      name="noteGlobale"
                      value={noteGlobale}
                      onChange={(event) => setNoteGlobale(event.target.value)}
                      placeholder="Instructions spéciales, précisions sur ta commande…"
                      rows={3}
                      maxLength={1000}
                      disabled={ordering}
                      style={{ width: "100%", background: C.grisDark, border: `1px solid ${C.border}`, color: C.blanc, padding: "12px 14px", fontSize: 13, fontFamily: "inherit", outline: "none", resize: "vertical", boxSizing: "border-box" }}
                      onFocus={(event) => { event.currentTarget.style.borderColor = C.rose; }}
                      onBlur={(event) => { event.currentTarget.style.borderColor = C.border; }}
                    />
                  </div>
                </div>

                <div className="lg:sticky" style={{ top: 80 }}>
                  <div style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: "28px 24px" }}>
                    <h2 style={{ color: C.rose, fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, margin: "0 0 20px" }}>Récapitulatif</h2>
                    {items.map((item) => (
                      <div key={item.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
                        <span style={{ color: C.gris, fontSize: 12, overflowWrap: "anywhere" }}>{item.produit} ×{item.quantite}</span>
                        <span style={{ color: C.blanc, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>{formatPrice(getUnitPriceCents(item) * item.quantite)}</span>
                      </div>
                    ))}
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "16px 0 0", marginTop: 8 }}>
                      <span style={{ color: C.blanc, fontWeight: 700, fontSize: 14 }}>Total</span>
                      <span style={{ color: C.rose, fontWeight: 900, fontSize: 22 }}>{formatPrice(totalCents)}</span>
                    </div>

                    <div style={{ marginTop: 20, paddingTop: 18, borderTop: `1px solid ${C.border}` }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                        <p style={{ color: C.blanc, fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", margin: 0 }}>Livraison à domicile</p>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={livraison}
                          aria-label="Activer la livraison à domicile"
                          disabled={ordering}
                          onClick={() => setLivraison((value) => !value)}
                          style={{
                            width: 46, height: 26, borderRadius: 13, flexShrink: 0, position: "relative", padding: 2,
                            border: `1px solid ${livraison ? C.rose : C.border}`,
                            background: livraison ? C.rose : C.grisMid,
                            cursor: ordering ? "wait" : "pointer",
                            transition: "background 0.2s, border-color 0.2s",
                          }}
                        >
                          <motion.span
                            style={{ display: "block", width: 20, height: 20, borderRadius: "50%", background: C.blanc }}
                            animate={{ x: livraison ? 20 : 0 }}
                            transition={{ type: "spring", stiffness: 500, damping: 30 }}
                          />
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {livraison && (
                          <motion.div
                            key="adresse-livraison"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3, ease: "easeOut" }}
                            style={{ overflow: "hidden" }}
                          >
                            <div style={{ paddingTop: 14 }}>
                              <label htmlFor="adresse-livraison" style={{ fontSize: 10, letterSpacing: "0.25em", textTransform: "uppercase", color: C.gris, display: "block", marginBottom: 8 }}>Adresse de livraison</label>
                              <textarea
                                id="adresse-livraison"
                                value={adresseLivraison}
                                onChange={(event) => setAdresseLivraison(event.target.value)}
                                placeholder="Rue, code postal, ville…"
                                rows={3}
                                maxLength={500}
                                disabled={ordering}
                                style={{ width: "100%", background: C.grisDark, border: `1px solid ${C.border}`, color: C.blanc, padding: "12px 14px", fontSize: 13, fontFamily: "inherit", outline: "none", resize: "vertical", boxSizing: "border-box" }}
                                onFocus={(event) => { event.currentTarget.style.borderColor = C.rose; }}
                                onBlur={(event) => { event.currentTarget.style.borderColor = C.border; }}
                              />
                              <p style={{ color: C.gris, fontSize: 11, lineHeight: 1.5, margin: "8px 0 0" }}>
                                Les frais de livraison sont à la charge de l&apos;acheteur. Les modalités seront à convenir par mail, en réponse à ta confirmation.
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <motion.button
                      type="submit"
                      disabled={busy || items.length === 0}
                      whileTap={!busy ? { scale: 0.98 } : {}}
                      style={{ width: "100%", marginTop: 20, background: busy ? C.grisMid : C.bordeaux, color: busy ? "#888" : C.blanc, border: "none", padding: 15, fontSize: 12, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase", cursor: busy ? "wait" : "pointer", fontFamily: "inherit", transition: "background 0.2s" }}
                    >
                      {ordering ? <motion.span animate={{ opacity: [1, 0.4, 1] }} transition={{ repeat: Infinity, duration: 1 }}>Traitement…</motion.span> : "Passer la commande →"}
                    </motion.button>

                    <p style={{ color: C.gris, fontSize: 11, textAlign: "center", margin: "12px 0 0", lineHeight: 1.5 }}>Tu recevras un email avec le lien de paiement. Retrait en boutique, ou livraison en option.</p>
                    <Link href="/boutique" style={{ display: "block", textAlign: "center", border: `1px solid ${C.border}`, color: C.gris, textDecoration: "none", padding: 10, marginTop: 16, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}>+ Boutique</Link>
                  </div>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
