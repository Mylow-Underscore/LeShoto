"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { FileText, X } from "lucide-react";
import { useAdminData } from "@/components/admin/AdminDataProvider";
import { DataState } from "@/components/admin/ui";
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
      className="w-[calc(100%_-_32px)] max-w-[480px] border border-[#222222] bg-[#111111] p-6 text-[#FFFFFF]"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-[18px] text-[#FF66C4]">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Fermer la fenêtre" className="cursor-pointer border-none bg-transparent text-[#FFFFFF]"><X /></button>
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
      <section aria-labelledby="create-client-title" className="mb-6 border border-[#222222] bg-[#111111] p-6">
        <h2 id="create-client-title" className="text-[13px] uppercase tracking-[.2em] text-[#FF66C4]">Créer un client</h2>
        <form onSubmit={createClient} className="mt-[18px] grid grid-cols-1 gap-3 md:grid-cols-2">
          {([
            ["nom", "Nom", "text"],
            ["prenom", "Prénom", "text"],
            ["tel", "Téléphone", "tel"],
            ["email", "E-mail", "email"],
          ] as const).map(([field, label, type]) => (
            <div key={field}>
              <label htmlFor={`create-${field}`} className="mb-1.5 block text-[11px] text-[#BFBFBF]">{label}{field === "nom" || field === "prenom" ? " *" : ""}</label>
              <input id={`create-${field}`} type={type} required={field === "nom" || field === "prenom"} autoComplete={field === "email" ? "email" : field === "tel" ? "tel" : "off"} value={createForm[field]} onChange={(event) => setCreateForm((current) => ({ ...current, [field]: event.target.value }))} className="box-border w-full border border-[#222222] bg-[#1A1A1A] p-[11px] text-[#FFFFFF]" />
            </div>
          ))}
          <div className="col-span-full" aria-live="polite">
            {createError ? <p role="alert" className="text-[#FF4444]">{createError}</p> : null}
            {newCode ? <p className="text-[#4FD080]">Client créé. Son nouveau code est <strong>{newCode}</strong>.</p> : null}
          </div>
          <button type="submit" disabled={creating} className={`col-span-full border-none p-3 text-[#FFFFFF] ${creating ? "cursor-wait bg-[#1A1A1A]" : "cursor-pointer bg-[#80004E]"}`}>{creating ? "Création…" : "Créer le client"}</button>
        </form>
      </section>

      <section aria-labelledby="clients-list-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <h2 id="clients-list-title" className="m-0 text-[13px] uppercase tracking-[.2em] text-[#FF66C4]">Clients ({filteredClients.length})</h2>
          <div>
            <label htmlFor="admin-client-search" className="sr-only">Rechercher un client</label>
            <input id="admin-client-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom, code, e-mail ou ID" className="border border-[#222222] bg-[#111111] p-2.5 text-[#FFFFFF]" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filteredClients.length === 0 ? <p className="text-[#BFBFBF]">Aucun client trouvé.</p> : null}
          {filteredClients.map((client) => (
            <article key={client.id} className="border border-[#222222] bg-[#111111] p-[18px]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="m-[0_0_4px] text-[16px]">{client.nomPrenom}</h3>
                  <p className="m-0 text-[12px] text-[#FF66C4]">{client.code}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => openModify(client)} aria-label={`Modifier ${client.nomPrenom}`} className="cursor-pointer border border-[#222222] bg-[#1A1A1A] p-[7px] text-[#FFFFFF]"><FileText size={17} /></button>
                  <button type="button" onClick={() => { setClientToDelete(client); setActionError(""); }} aria-label={`Supprimer ${client.nomPrenom}`} className="cursor-pointer border border-[#FF4444] bg-[#3a0000] p-[7px] text-[#FFFFFF]"><X size={17} /></button>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
                <div><dt className="text-[#BFBFBF]">Solde</dt><dd>{client.points} pts</dd></div>
                <div><dt className="text-[#BFBFBF]">Cumul</dt><dd>{client.pointsTotal} pts</dd></div>
                <div><dt className="text-[#BFBFBF]">Bons</dt><dd>{client.bonus}</dd></div>
                <div><dt className="text-[#BFBFBF]">Achats</dt><dd>{client.achats}</dd></div>
                <div className="col-span-full"><dt className="text-[#BFBFBF]">Contact</dt><dd>{client.email || client.tel || "Non renseigné"}</dd></div>
                <div className="col-span-full"><dt className="text-[#BFBFBF]">Client depuis</dt><dd>{formatDate(client.createdAt)}</dd></div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      {clientToModify ? (
        <Modal title={`Modifier ${clientToModify.nomPrenom}`} onClose={() => { if (!actionLoading) setClientToModify(null); }}>
          <form onSubmit={modifyClient} className="mt-[18px] grid gap-[14px]">
            {([
              ["nomPrenom", "Nom et prénom", "text"],
              ["tel", "Téléphone", "tel"],
              ["email", "E-mail", "email"],
            ] as const).map(([field, label, type]) => (
              <div key={field}>
                <label htmlFor={`modify-${field}`}>{label}</label>
                <input id={`modify-${field}`} type={type} required={field === "nomPrenom"} value={modifyForm[field]} onChange={(event) => setModifyForm((current) => ({ ...current, [field]: event.target.value }))} className="mt-1.5 box-border w-full border border-[#222222] bg-[#1A1A1A] p-[11px] text-[#FFFFFF]" />
              </div>
            ))}
            {actionError ? <p role="alert" className="text-[#FF4444]">{actionError}</p> : null}
            <button type="submit" disabled={actionLoading} className={`border-none bg-[#80004E] p-3 text-[#FFFFFF] ${actionLoading ? "cursor-wait" : "cursor-pointer"}`}>{actionLoading ? "Enregistrement…" : "Enregistrer"}</button>
          </form>
        </Modal>
      ) : null}

      {clientToDelete ? (
        <Modal title="Confirmer la suppression" onClose={() => { if (!actionLoading) setClientToDelete(null); }}>
          <p className="leading-[1.6]">Supprimer <strong>{clientToDelete.nomPrenom}</strong> ? Cette action est impossible si le client possède des données liées et ne peut pas être annulée.</p>
          {actionError ? <p role="alert" className="text-[#FF4444]">{actionError}</p> : null}
          <div className="mt-5 flex justify-end gap-2.5">
            <button type="button" disabled={actionLoading} onClick={() => setClientToDelete(null)} className="cursor-pointer border-none bg-[#1A1A1A] p-2.5 text-[#FFFFFF]">Annuler</button>
            <button type="button" disabled={actionLoading} onClick={deleteClient} className={`border-none bg-[#7a0000] p-2.5 text-[#FFFFFF] ${actionLoading ? "cursor-wait" : "cursor-pointer"}`}>{actionLoading ? "Suppression…" : "Supprimer"}</button>
          </div>
        </Modal>
      ) : null}
    </motion.div>
  );
}
