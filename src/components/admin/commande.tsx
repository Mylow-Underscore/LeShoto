"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import { DataState } from "@/components/admin/ui";
import { ClientSearchSelect } from "@/components/admin/ClientSearchSelect";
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
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} aria-labelledby="onsite-order-title" className="max-w-[720px] border border-[#222222] bg-[#111111] p-6">
      <h2 id="onsite-order-title" className="mt-0 text-[12px] uppercase tracking-[.25em] text-[#FF66C4]">Ajouter une commande sur place</h2>
      <p className="text-[13px] leading-[1.6] text-[#BFBFBF]">La commande est marquée comme récupérée et les points sont crédités dans la même transaction. Une relance identique ne crée pas de doublon.</p>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-[18px]">
        <div>
          <ClientSearchSelect
            id="onsite-client"
            label="Client"
            required
            value={form.codeclient}
            onChange={(value) => updateForm("codeclient", value)}
            onSelect={(client) => updateForm("codeclient", client.code)}
          />
          {selectedClient ? <p className="text-[12px] text-[#BFBFBF]">Solde actuel : {selectedClient.points} pts · {selectedClient.bonus} bon(s)</p> : null}
        </div>

        <div>
          <label htmlFor="onsite-amount" className="mb-2 block text-[11px] text-[#BFBFBF]">Montant de la commande (€)</label>
          <input id="onsite-amount" type="number" min="0.01" step="0.01" inputMode="decimal" required value={form.points} onChange={(event) => updateForm("points", event.target.value)} placeholder="Ex : 19.90" className="box-border w-full border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]" />
        </div>

        <div>
          <label htmlFor="onsite-details" className="mb-2 block text-[11px] text-[#BFBFBF]">Détail de la commande</label>
          <textarea id="onsite-details" required maxLength={1000} rows={4} value={form.details} onChange={(event) => updateForm("details", event.target.value)} placeholder="Produits, quantités et précisions…" className="box-border w-full resize-y border border-[#222222] bg-[#1A1A1A] p-3 text-[#FFFFFF]" />
          <p className="text-right text-[11px] text-[#BFBFBF]">{form.details.length}/1000</p>
        </div>

        <div aria-live="polite">
          {formError ? <p role="alert" className="text-[#FF4444]">{formError}</p> : null}
          {result ? (
            <p className="text-[#4FD080]">
              {result.duplicate ? `Commande #${result.id} déjà enregistrée : aucun doublon créé.` : `Commande #${result.id} créée avec succès.`}
              {!result.duplicate && result.points > 0 ? ` +${result.points} points crédités.` : ""}
            </p>
          ) : null}
        </div>

        <button type="submit" disabled={creating} className={`border-none p-[14px] font-extrabold uppercase tracking-[.12em] text-[#FFFFFF] ${creating ? "cursor-wait bg-[#1A1A1A]" : "cursor-pointer bg-[#80004E]"}`}>
          {creating ? "Création…" : "Créer la commande"}
        </button>
      </form>
    </motion.section>
  );
}
