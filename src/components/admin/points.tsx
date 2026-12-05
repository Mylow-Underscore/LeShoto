"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import { C, DataState } from "@/components/admin/ui";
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
    <div role="group" aria-label={name} style={{ display: "flex", gap: 8 }}>
      {(["ajouter", "retirer"] as const).map((operation) => (
        <button key={operation} type="button" aria-pressed={value === operation} onClick={() => onChange(operation)} style={{ flex: 1, background: value === operation ? C.bordeaux : C.grisMid, color: C.blanc, border: `1px solid ${value === operation ? C.rose : C.border}`, padding: 10, cursor: "pointer" }}>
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
      <form onSubmit={submitPoints} style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: 24 }}>
        <h2 style={{ color: C.rose, fontSize: 12, textTransform: "uppercase", letterSpacing: ".2em" }}>Ajuster les points</h2>
        <p style={{ color: C.gris, fontSize: 13 }}>Le solde disponible et le cumul gagné sont mis à jour dans une transaction avec l’historique.</p>
        <div style={{ display: "grid", gap: 14 }}>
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
          {selectedPointsClient ? <p style={{ color: C.gris, fontSize: 12 }}>Cumul gagné : {selectedPointsClient.pointsTotal} pts · Niveau {selectedPointsClient.level ?? selectedPointsClient.niveau ?? 0}</p> : null}
          <OperationButtons name="Opération sur les points" value={pointsForm.operation} onChange={(operation) => setPointsForm((current) => ({ ...current, operation }))} />
          <div>
            <label htmlFor="points-amount">Montant en points</label>
            <input id="points-amount" required type="number" min="1" step="1" value={pointsForm.montant} onChange={(event) => setPointsForm((current) => ({ ...current, montant: event.target.value }))} style={{ width: "100%", marginTop: 6, padding: 11, background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, boxSizing: "border-box" }} />
          </div>
          <div>
            <label htmlFor="points-reason">Raison (optionnel)</label>
            <input id="points-reason" maxLength={300} value={pointsForm.raison} onChange={(event) => setPointsForm((current) => ({ ...current, raison: event.target.value }))} style={{ width: "100%", marginTop: 6, padding: 11, background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, boxSizing: "border-box" }} />
          </div>
          <div aria-live="polite">
            {pointsError ? <p role="alert" style={{ color: C.error }}>{pointsError}</p> : null}
            {pointsMessage ? <p style={{ color: C.success }}>{pointsMessage}</p> : null}
          </div>
          <button type="submit" disabled={pointsLoading} style={{ padding: 12, background: pointsLoading ? C.grisMid : C.bordeaux, color: C.blanc, border: "none", cursor: pointsLoading ? "wait" : "pointer" }}>{pointsLoading ? "Mise à jour…" : "Appliquer les points"}</button>
        </div>
      </form>

      <form onSubmit={submitVouchers} style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: 24 }}>
        <h2 style={{ color: C.rose, fontSize: 12, textTransform: "uppercase", letterSpacing: ".2em" }}>Ajuster les bons</h2>
        <p style={{ color: C.gris, fontSize: 13 }}>Un bon vaut {VALEUR_BON}€. Les ajouts et retraits sont protégés contre les écritures concurrentes.</p>
        <div style={{ display: "grid", gap: 14 }}>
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
          {selectedVoucherClient ? <p style={{ color: C.gris, fontSize: 12 }}>Valeur disponible : {selectedVoucherClient.bonus * VALEUR_BON}€</p> : null}
          <OperationButtons name="Opération sur les bons" value={voucherForm.operation} onChange={(operation) => setVoucherForm((current) => ({ ...current, operation }))} />
          <div>
            <label htmlFor="voucher-amount">Nombre de bons</label>
            <input id="voucher-amount" required type="number" min="1" step="1" value={voucherForm.montant} onChange={(event) => setVoucherForm((current) => ({ ...current, montant: event.target.value }))} style={{ width: "100%", marginTop: 6, padding: 11, background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, boxSizing: "border-box" }} />
          </div>
          <div>
            <label htmlFor="voucher-reason">Raison (optionnel)</label>
            <input id="voucher-reason" maxLength={300} value={voucherForm.raison} onChange={(event) => setVoucherForm((current) => ({ ...current, raison: event.target.value }))} style={{ width: "100%", marginTop: 6, padding: 11, background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, boxSizing: "border-box" }} />
          </div>
          <div aria-live="polite">
            {voucherError ? <p role="alert" style={{ color: C.error }}>{voucherError}</p> : null}
            {voucherMessage ? <p style={{ color: C.success }}>{voucherMessage}</p> : null}
          </div>
          <button type="submit" disabled={voucherLoading} style={{ padding: 12, background: voucherLoading ? C.grisMid : C.bordeaux, color: C.blanc, border: "none", cursor: voucherLoading ? "wait" : "pointer" }}>{voucherLoading ? "Mise à jour…" : "Appliquer les bons"}</button>
        </div>
      </form>
    </motion.div>
  );
}
