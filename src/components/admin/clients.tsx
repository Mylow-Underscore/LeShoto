"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { FileText, X } from "lucide-react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import { C, DataState } from "@/components/admin/ui";
import { formatDate } from "@/lib/format";
import type { ClientDTO } from "@/types/api";

const emptyCreateForm = { nom: "", prenom: "", tel: "", email: "" };

function Modal({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      style={{ background: C.grisDark, color: C.blanc, border: `1px solid ${C.border}`, padding: 24, maxWidth: 480, width: "calc(100% - 32px)" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
        <h2 style={{ color: C.rose, fontSize: 18 }}>{title}</h2>
        <button type="button" onClick={onClose} aria-label="Fermer la fenêtre" style={{ background: "none", color: C.blanc, border: "none", cursor: "pointer" }}><X /></button>
      </div>
      {children}
    </dialog>
  );
}

export const Clients = () => {
  const { clients, setClients, loading, error, refresh } = useAdminData();
  const [search, setSearch] = useState("");
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [newCode, setNewCode] = useState("");
  const [clientToDelete, setClientToDelete] = useState<ClientDTO | null>(null);
  const [clientToModify, setClientToModify] = useState<ClientDTO | null>(null);
  const [modifyForm, setModifyForm] = useState({ nomPrenom: "", tel: "", email: "" });
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");

  const filteredClients = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return clients;
    return clients.filter((client) => client.nomPrenom.toLowerCase().includes(query)
      || client.code.toLowerCase().includes(query)
      || (client.email ?? "").toLowerCase().includes(query)
      || String(client.id) === query);
  }, [clients, search]);

  async function createClient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;
    setCreating(true);
    setCreateError("");
    setNewCode("");

    try {
      const response = await fetch("/api/clients/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Impossible de créer le client.");

      setNewCode(data.code);
      setCreateForm(emptyCreateForm);
      await refresh();
    } catch (reason) {
      setCreateError(reason instanceof Error ? reason.message : "Impossible de créer le client.");
    } finally {
      setCreating(false);
    }
  }

  function openModify(client: ClientDTO) {
    setClientToModify(client);
    setModifyForm({
      nomPrenom: client.nomPrenom,
      tel: client.tel ?? "",
      email: client.email ?? "",
    });
    setActionError("");
  }

  async function modifyClient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clientToModify || actionLoading) return;
    setActionLoading(true);
    setActionError("");

    try {
      const response = await fetch("/api/clients/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: clientToModify.id, ...modifyForm }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Impossible de modifier le client.");

      setClients((current) => current.map((client) => client.id === data.client.id ? {
        ...client,
        nomPrenom: data.client.nom_Prenom,
        tel: data.client.tel,
        email: data.client.email,
      } : client));
      setClientToModify(null);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Impossible de modifier le client.");
    } finally {
      setActionLoading(false);
    }
  }

  async function deleteClient() {
    if (!clientToDelete || actionLoading) return;
    setActionLoading(true);
    setActionError("");

    try {
      const response = await fetch("/api/clients/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: clientToDelete.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Impossible de supprimer le client.");

      setClients((current) => current.filter((client) => client.id !== clientToDelete.id));
      setClientToDelete(null);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Impossible de supprimer le client.");
    } finally {
      setActionLoading(false);
    }
  }

  if (loading || error) return <DataState loading={loading} error={error} onRetry={refresh} />;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <section aria-labelledby="create-client-title" style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: 24, marginBottom: 24 }}>
        <h2 id="create-client-title" style={{ color: C.rose, fontSize: 13, textTransform: "uppercase", letterSpacing: ".2em" }}>Créer un client</h2>
        <form onSubmit={createClient} className="grid grid-cols-1 gap-3 md:grid-cols-2" style={{ marginTop: 18 }}>
          {([
            ["nom", "Nom", "text"],
            ["prenom", "Prénom", "text"],
            ["tel", "Téléphone", "tel"],
            ["email", "E-mail", "email"],
          ] as const).map(([field, label, type]) => (
            <div key={field}>
              <label htmlFor={`create-${field}`} style={{ display: "block", color: C.gris, fontSize: 11, marginBottom: 6 }}>{label}{field === "nom" || field === "prenom" ? " *" : ""}</label>
              <input id={`create-${field}`} type={type} required={field === "nom" || field === "prenom"} autoComplete={field === "email" ? "email" : field === "tel" ? "tel" : "off"} value={createForm[field]} onChange={(event) => setCreateForm((current) => ({ ...current, [field]: event.target.value }))} style={{ width: "100%", background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, padding: 11, boxSizing: "border-box" }} />
            </div>
          ))}
          <div style={{ gridColumn: "1 / -1" }} aria-live="polite">
            {createError ? <p role="alert" style={{ color: C.error }}>{createError}</p> : null}
            {newCode ? <p style={{ color: C.success }}>Client créé. Son nouveau code est <strong>{newCode}</strong>.</p> : null}
          </div>
          <button type="submit" disabled={creating} style={{ gridColumn: "1 / -1", background: creating ? C.grisMid : C.bordeaux, color: C.blanc, border: "none", padding: 12, cursor: creating ? "wait" : "pointer" }}>{creating ? "Création…" : "Créer le client"}</button>
        </form>
      </section>

      <section aria-labelledby="clients-list-title">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>
          <h2 id="clients-list-title" style={{ color: C.rose, fontSize: 13, textTransform: "uppercase", letterSpacing: ".2em", margin: 0 }}>Clients ({filteredClients.length})</h2>
          <div>
            <label htmlFor="admin-client-search" className="sr-only">Rechercher un client</label>
            <input id="admin-client-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom, code, e-mail ou ID" style={{ background: C.grisDark, color: C.blanc, border: `1px solid ${C.border}`, padding: 10 }} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filteredClients.length === 0 ? <p style={{ color: C.gris }}>Aucun client trouvé.</p> : null}
          {filteredClients.map((client) => (
            <article key={client.id} style={{ background: C.grisDark, border: `1px solid ${C.border}`, padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start" }}>
                <div>
                  <h3 style={{ margin: "0 0 4px", fontSize: 16 }}>{client.nomPrenom}</h3>
                  <p style={{ color: C.rose, fontSize: 12, margin: 0 }}>{client.code}</p>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" onClick={() => openModify(client)} aria-label={`Modifier ${client.nomPrenom}`} style={{ background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, padding: 7, cursor: "pointer" }}><FileText size={17} /></button>
                  <button type="button" onClick={() => { setClientToDelete(client); setActionError(""); }} aria-label={`Supprimer ${client.nomPrenom}`} style={{ background: "#3a0000", color: C.blanc, border: `1px solid ${C.error}`, padding: 7, cursor: "pointer" }}><X size={17} /></button>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2" style={{ fontSize: 12, marginTop: 16 }}>
                <div><dt style={{ color: C.gris }}>Solde</dt><dd>{client.points} pts</dd></div>
                <div><dt style={{ color: C.gris }}>Cumul</dt><dd>{client.pointsTotal} pts</dd></div>
                <div><dt style={{ color: C.gris }}>Bons</dt><dd>{client.bonus}</dd></div>
                <div><dt style={{ color: C.gris }}>Achats</dt><dd>{client.achats}</dd></div>
                <div style={{ gridColumn: "1 / -1" }}><dt style={{ color: C.gris }}>Contact</dt><dd>{client.email || client.tel || "Non renseigné"}</dd></div>
                <div style={{ gridColumn: "1 / -1" }}><dt style={{ color: C.gris }}>Client depuis</dt><dd>{formatDate(client.createdAt)}</dd></div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      {clientToModify ? (
        <Modal title={`Modifier ${clientToModify.nomPrenom}`} onClose={() => { if (!actionLoading) setClientToModify(null); }}>
          <form onSubmit={modifyClient} style={{ display: "grid", gap: 14, marginTop: 18 }}>
            {([
              ["nomPrenom", "Nom et prénom", "text"],
              ["tel", "Téléphone", "tel"],
              ["email", "E-mail", "email"],
            ] as const).map(([field, label, type]) => (
              <div key={field}>
                <label htmlFor={`modify-${field}`}>{label}</label>
                <input id={`modify-${field}`} type={type} required={field === "nomPrenom"} value={modifyForm[field]} onChange={(event) => setModifyForm((current) => ({ ...current, [field]: event.target.value }))} style={{ width: "100%", marginTop: 6, background: C.grisMid, color: C.blanc, border: `1px solid ${C.border}`, padding: 11, boxSizing: "border-box" }} />
              </div>
            ))}
            {actionError ? <p role="alert" style={{ color: C.error }}>{actionError}</p> : null}
            <button type="submit" disabled={actionLoading} style={{ background: C.bordeaux, color: C.blanc, border: "none", padding: 12, cursor: actionLoading ? "wait" : "pointer" }}>{actionLoading ? "Enregistrement…" : "Enregistrer"}</button>
          </form>
        </Modal>
      ) : null}

      {clientToDelete ? (
        <Modal title="Confirmer la suppression" onClose={() => { if (!actionLoading) setClientToDelete(null); }}>
          <p style={{ lineHeight: 1.6 }}>Supprimer <strong>{clientToDelete.nomPrenom}</strong> ? Cette action est impossible si le client possède des données liées et ne peut pas être annulée.</p>
          {actionError ? <p role="alert" style={{ color: C.error }}>{actionError}</p> : null}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
            <button type="button" disabled={actionLoading} onClick={() => setClientToDelete(null)} style={{ background: C.grisMid, color: C.blanc, border: "none", padding: 10, cursor: "pointer" }}>Annuler</button>
            <button type="button" disabled={actionLoading} onClick={deleteClient} style={{ background: "#7a0000", color: C.blanc, border: "none", padding: 10, cursor: actionLoading ? "wait" : "pointer" }}>{actionLoading ? "Suppression…" : "Supprimer"}</button>
          </div>
        </Modal>
      ) : null}
    </motion.div>
  );
}
