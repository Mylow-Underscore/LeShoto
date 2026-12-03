"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import { C, DataState } from "@/components/admin/ui";
import { parseEuroAmountToCents } from "@/lib/loyalty";

const initialForm = { codeclient: "", points: "", details: "" };

export const Commande = () => {
  const { clients, loading, error, refresh } = useAdminData();
  const [form, setForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [result, setResult] = useState<{ id: number; points: number; duplicate: boolean } | null>(null);
  const idempotencyKey = useRef<string | null>(null);

  function updateForm(field: keyof typeof initialForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    idempotencyKey.current = null;
    setFormError("");
    setResult(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;

    const totalCents = parseEuroAmountToCents(form.points);
    if (!form.codeclient || !totalCents || !form.details.trim()) {
      setFormError("Sélectionne un client, un montant supérieur à 0 et un détail.");
      return;
    }

    setCreating(true);
    setFormError("");
    setResult(null);
    idempotencyKey.current ??= crypto.randomUUID();

    try {
      const response = await fetch("/api/clients/commande", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codeclient: form.codeclient,
          points: form.points,
          details: form.details.trim(),
          idempotencyKey: idempotencyKey.current,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Impossible de créer la commande.");

      setResult({
        id: data.commande.id,
        points: data.pointsCredites ?? 0,
        duplicate: Boolean(data.duplicate),
      });
      setForm(initialForm);
      idempotencyKey.current = null;
      await refresh();
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : "Impossible de créer la commande.");
    } finally {
      setCreating(false);
    }
  }

  if (loading || error) return <DataState loading={loading} error={error} onRetry={refresh} />;

  const selectedClient = clients.find((client) => client.code === form.codeclient);

  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} aria-labelledby="onsite-order-title" style={{ maxWidth: 720, background: C.grisDark, border: `1px solid ${C.border}`, padding: "24px" }}>
      <h2 id="onsite-order-title" style={{ color: C.rose, fontSize: 12, letterSpacing: ".25em", textTransform: "uppercase", marginTop: 0 }}>Ajouter une commande sur place</h2>
      <p style={{ color: C.gris, fontSize: 13, lineHeight: 1.6 }}>La commande est marquée comme récupérée et les points sont crédités dans la même transaction. Une relance identique ne crée pas de doublon.</p>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 18, marginTop: 24 }}>
        <div>
          <label htmlFor="onsite-client" style={{ display: "block", color: C.gris, fontSize: 11, marginBottom: 8 }}>Client</label>
          <select id="onsite-client" required value={form.codeclient} onChange={(event) => updateForm("codeclient", event.target.value)} style={{ width: "100%", background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, padding: 12 }}>
            <option value="">Sélectionner un client…</option>
            {clients.map((client) => (
              <option key={client.id} value={client.code}>{client.nomPrenom} — {client.code} ({client.points} pts)</option>
            ))}
          </select>
          {selectedClient ? <p style={{ color: C.gris, fontSize: 12 }}>Solde actuel : {selectedClient.points} pts · {selectedClient.bonus} bon(s)</p> : null}
        </div>

        <div>
          <label htmlFor="onsite-amount" style={{ display: "block", color: C.gris, fontSize: 11, marginBottom: 8 }}>Montant de la commande (€)</label>
          <input id="onsite-amount" type="number" min="0.01" step="0.01" inputMode="decimal" required value={form.points} onChange={(event) => updateForm("points", event.target.value)} placeholder="Ex : 19.90" style={{ width: "100%", background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, padding: 12, boxSizing: "border-box" }} />
        </div>

        <div>
          <label htmlFor="onsite-details" style={{ display: "block", color: C.gris, fontSize: 11, marginBottom: 8 }}>Détail de la commande</label>
          <textarea id="onsite-details" required maxLength={1000} rows={4} value={form.details} onChange={(event) => updateForm("details", event.target.value)} placeholder="Produits, quantités et précisions…" style={{ width: "100%", background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, padding: 12, resize: "vertical", boxSizing: "border-box" }} />
          <p style={{ color: C.gris, fontSize: 11, textAlign: "right" }}>{form.details.length}/1000</p>
        </div>

        <div aria-live="polite">
          {formError ? <p role="alert" style={{ color: C.error }}>{formError}</p> : null}
          {result ? (
            <p style={{ color: C.success }}>
              {result.duplicate ? `Commande #${result.id} déjà enregistrée : aucun doublon créé.` : `Commande #${result.id} créée avec succès.`}
              {!result.duplicate && result.points > 0 ? ` +${result.points} points crédités.` : ""}
            </p>
          ) : null}
        </div>

        <button type="submit" disabled={creating} style={{ background: creating ? C.grisMid : C.bordeaux, color: C.blanc, border: "none", padding: 14, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".12em", cursor: creating ? "wait" : "pointer" }}>
          {creating ? "Création…" : "Créer la commande"}
        </button>
      </form>
    </motion.section>
  );
}
