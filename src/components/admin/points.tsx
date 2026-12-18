"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import { DataState } from "@/components/admin/ui";
import { ClientSearchSelect } from "@/components/admin/ClientSearchSelect";
import { VALEUR_BON } from "@/constants";

type Operation = "ajouter" | "retirer";
type PointsForm = { clientId: string; operation: Operation; montant: string; raison: string };

const initialPointsForm: PointsForm = { clientId: "", operation: "ajouter", montant: "", raison: "" };
const initialVoucherForm: PointsForm = { clientId: "", operation: "ajouter", montant: "", raison: "" };

function OperationButtons({ value, onChange, name }: {
  value: Operation;
  onChange: (operation: Operation) => void;
  name: string;
}) {
  return (
    <div role="group" aria-label={name} className="flex gap-2">
      {(["ajouter", "retirer"] as const).map((operation) => (
        <button key={operation} type="button" aria-pressed={value === operation} onClick={() => onChange(operation)} className={`flex-1 cursor-pointer border p-2.5 text-[#FFFFFF] ${value === operation ? "border-[#FF66C4] bg-[#80004E]" : "border-[#222222] bg-[#1A1A1A]"}`}>
          {operation === "ajouter" ? "+ Ajouter" : "− Retirer"}
        </button>
      ))}
    </div>
  );
}

export const Points = () => {
  const { clients, setClients, loading, error, refresh } = useAdminData();
  const [pointsForm, setPointsForm] = useState(initialPointsForm);
  const [voucherForm, setVoucherForm] = useState(initialVoucherForm);
  const [pointsClientSearch, setPointsClientSearch] = useState("");
  const [voucherClientSearch, setVoucherClientSearch] = useState("");
  const [pointsLoading, setPointsLoading] = useState(false);
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [pointsError, setPointsError] = useState("");
  const [voucherError, setVoucherError] = useState("");
  const [pointsMessage, setPointsMessage] = useState("");
  const [voucherMessage, setVoucherMessage] = useState("");

  async function submitPoints(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pointsLoading) return;
    if (!pointsForm.clientId || !pointsForm.montant) {
      setPointsError("Sélectionne un client et un montant.");
      return;
    }

    setPointsLoading(true);
    setPointsError("");
    setPointsMessage("");
    try {
      const response = await fetch("/api/clients/points", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...pointsForm, clientId: Number(pointsForm.clientId) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Impossible de modifier les points.");

      setClients((current) => current.map((client) => client.id === Number(pointsForm.clientId) ? {
        ...client,
        points: data.nouveauTotal,
        pointsTotal: data.pointsTotal,
        level: data.niveau,
        niveau: data.niveau,
      } : client));
      setPointsMessage(`${data.delta} pts pour ${data.nomPrenom}. Nouveau solde : ${data.nouveauTotal} pts.`);
      setPointsForm((current) => ({ ...current, montant: "", raison: "" }));
    } catch (reason) {
      setPointsError(reason instanceof Error ? reason.message : "Impossible de modifier les points.");
    } finally {
      setPointsLoading(false);
    }
  }

  async function submitVouchers(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (voucherLoading) return;
    if (!voucherForm.clientId || !voucherForm.montant) {
      setVoucherError("Sélectionne un client et un nombre de bons.");
      return;
    }

    setVoucherLoading(true);
    setVoucherError("");
    setVoucherMessage("");
    try {
      const response = await fetch("/api/clients/bons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...voucherForm, clientId: Number(voucherForm.clientId) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Impossible de modifier les bons.");

      setClients((current) => current.map((client) => client.id === Number(voucherForm.clientId) ? {
        ...client,
        bonus: data.bonsDisponibles,
      } : client));
      setVoucherMessage(`${data.delta} bon(s). Nouveau solde : ${data.bonsDisponibles} bon(s), soit ${data.bonsDisponibles * VALEUR_BON}€.`);
      setVoucherForm((current) => ({ ...current, montant: "", raison: "" }));
    } catch (reason) {
      setVoucherError(reason instanceof Error ? reason.message : "Impossible de modifier les bons.");
    } finally {
      setVoucherLoading(false);
    }
  }

  if (loading || error) return <DataState loading={loading} error={error} onRetry={refresh} />;

  const selectedPointsClient = clients.find((client) => client.id === Number(pointsForm.clientId));
  const selectedVoucherClient = clients.find((client) => client.id === Number(voucherForm.clientId));

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <form onSubmit={submitPoints} className="border border-[#222222] bg-[#111111] p-6">
        <h2 className="text-[12px] uppercase tracking-[.2em] text-[#FF66C4]">Ajuster les points</h2>
        <p className="text-[13px] text-[#BFBFBF]">Le solde disponible et le cumul gagné sont mis à jour dans une transaction avec l’historique.</p>
        <div className="grid gap-[14px]">
          <ClientSearchSelect
            id="points-client"
            label="Client"
            required
            value={pointsClientSearch}
            onChange={(value) => {
              setPointsClientSearch(value);
              setPointsForm((current) => ({ ...current, clientId: "" }));
            }}
            onSelect={(client) => {
              setPointsClientSearch(client.code);
              setPointsForm((current) => ({ ...current, clientId: String(client.id) }));
            }}
          />
          {selectedPointsClient ? <p className="text-[12px] text-[#BFBFBF]">Cumul gagné : {selectedPointsClient.pointsTotal} pts · Niveau {selectedPointsClient.level ?? selectedPointsClient.niveau ?? 0}</p> : null}
          <OperationButtons name="Opération sur les points" value={pointsForm.operation} onChange={(operation) => setPointsForm((current) => ({ ...current, operation }))} />
          <div>
            <label htmlFor="points-amount">Montant en points</label>
            <input id="points-amount" required type="number" min="1" step="1" value={pointsForm.montant} onChange={(event) => setPointsForm((current) => ({ ...current, montant: event.target.value }))} className="mt-1.5 box-border w-full border border-[#222222] bg-[#1A1A1A] p-[11px] text-[#FFFFFF]" />
          </div>
          <div>
            <label htmlFor="points-reason">Raison (optionnel)</label>
            <input id="points-reason" maxLength={300} value={pointsForm.raison} onChange={(event) => setPointsForm((current) => ({ ...current, raison: event.target.value }))} className="mt-1.5 box-border w-full border border-[#222222] bg-[#1A1A1A] p-[11px] text-[#FFFFFF]" />
          </div>
          <div aria-live="polite">
            {pointsError ? <p role="alert" className="text-[#FF4444]">{pointsError}</p> : null}
            {pointsMessage ? <p className="text-[#4FD080]">{pointsMessage}</p> : null}
          </div>
          <button type="submit" disabled={pointsLoading} className={`border-none p-3 text-[#FFFFFF] ${pointsLoading ? "cursor-wait bg-[#1A1A1A]" : "cursor-pointer bg-[#80004E]"}`}>{pointsLoading ? "Mise à jour…" : "Appliquer les points"}</button>
        </div>
      </form>

      <form onSubmit={submitVouchers} className="border border-[#222222] bg-[#111111] p-6">
        <h2 className="text-[12px] uppercase tracking-[.2em] text-[#FF66C4]">Ajuster les bons</h2>
        <p className="text-[13px] text-[#BFBFBF]">Un bon vaut {VALEUR_BON}€. Les ajouts et retraits sont protégés contre les écritures concurrentes.</p>
        <div className="grid gap-[14px]">
          <ClientSearchSelect
            id="voucher-client"
            label="Client"
            required
            value={voucherClientSearch}
            onChange={(value) => {
              setVoucherClientSearch(value);
              setVoucherForm((current) => ({ ...current, clientId: "" }));
            }}
            onSelect={(client) => {
              setVoucherClientSearch(client.code);
              setVoucherForm((current) => ({ ...current, clientId: String(client.id) }));
            }}
            resultMeta={(client) => `${client.bonus} bon(s)`}
          />
          {selectedVoucherClient ? <p className="text-[12px] text-[#BFBFBF]">Valeur disponible : {selectedVoucherClient.bonus * VALEUR_BON}€</p> : null}
          <OperationButtons name="Opération sur les bons" value={voucherForm.operation} onChange={(operation) => setVoucherForm((current) => ({ ...current, operation }))} />
          <div>
            <label htmlFor="voucher-amount">Nombre de bons</label>
            <input id="voucher-amount" required type="number" min="1" step="1" value={voucherForm.montant} onChange={(event) => setVoucherForm((current) => ({ ...current, montant: event.target.value }))} className="mt-1.5 box-border w-full border border-[#222222] bg-[#1A1A1A] p-[11px] text-[#FFFFFF]" />
          </div>
          <div>
            <label htmlFor="voucher-reason">Raison (optionnel)</label>
            <input id="voucher-reason" maxLength={300} value={voucherForm.raison} onChange={(event) => setVoucherForm((current) => ({ ...current, raison: event.target.value }))} className="mt-1.5 box-border w-full border border-[#222222] bg-[#1A1A1A] p-[11px] text-[#FFFFFF]" />
          </div>
          <div aria-live="polite">
            {voucherError ? <p role="alert" className="text-[#FF4444]">{voucherError}</p> : null}
            {voucherMessage ? <p className="text-[#4FD080]">{voucherMessage}</p> : null}
          </div>
          <button type="submit" disabled={voucherLoading} className={`border-none p-3 text-[#FFFFFF] ${voucherLoading ? "cursor-wait bg-[#1A1A1A]" : "cursor-pointer bg-[#80004E]"}`}>{voucherLoading ? "Mise à jour…" : "Appliquer les bons"}</button>
        </div>
      </form>
    </motion.div>
  );
}
