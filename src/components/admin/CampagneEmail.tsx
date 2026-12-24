"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";

const TAILLE_LOT = 10;

export const CampagneEmail = () => {
  const [total, setTotal] = useState<number | null>(null);
  const [sujet, setSujet] = useState("");
  const [message, setMessage] = useState("");
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [erreur, setErreur] = useState("");
  const [progres, setProgres] = useState({ traites: 0, envoyes: 0, echoues: 0 });
  const [termine, setTermine] = useState(false);

  useEffect(() => {
    fetch("/api/admin/email")
      .then((response) => response.json())
      .then((data) => {
        if (typeof data.total === "number") setTotal(data.total);
        else setErreur(data.error ?? "Impossible de charger le nombre de destinataires.");
      })
      .catch(() => setErreur("Impossible de charger le nombre de destinataires."));
  }, []);

  async function envoyer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (envoiEnCours || total === null || total === 0) return;
    if (!window.confirm(`Envoyer ce message à ${total} client${total > 1 ? "s" : ""} ?`)) return;

    setEnvoiEnCours(true);
    setErreur("");
    setTermine(false);
    setProgres({ traites: 0, envoyes: 0, echoues: 0 });
    try {
      let offset = 0;
      let traites = 0;
      let envoyes = 0;
      let echoues = 0;
      for (;;) {
        const response = await fetch("/api/admin/email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sujet, message, offset, limit: TAILLE_LOT }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Échec de l’envoi.");
        traites += data.sent + data.failed;
        envoyes += data.sent;
        echoues += data.failed;
        offset = data.nextOffset;
        setProgres({ traites, envoyes, echoues });
        if (data.done) break;
      }
      setTermine(true);
    } catch (reason) {
      setErreur(reason instanceof Error ? reason.message : "Échec de l’envoi.");
    } finally {
      setEnvoiEnCours(false);
    }
  }

  const pourcentage = total && total > 0 ? Math.round((progres.traites / total) * 100) : 0;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-[720px]">
      <form onSubmit={envoyer} className="border border-[#222222] bg-[#111111] p-6">
        <h2 className="text-[12px] uppercase tracking-[.2em] text-[#FF66C4]">Campagne email</h2>
        <p className="text-[13px] text-[#BFBFBF]">
          {total === null
            ? "Chargement du nombre de destinataires…"
            : total === 0
              ? "Aucun client n’a d’adresse email renseignée."
              : `Ce message sera envoyé un par un à ${total} client${total > 1 ? "s" : ""} ayant une adresse email valide.`}
        </p>
        <div className="mt-[14px] grid gap-[14px]">
          <div>
            <label htmlFor="campagne-sujet">Sujet</label>
            <input
              id="campagne-sujet"
              required
              maxLength={150}
              value={sujet}
              onChange={(event) => setSujet(event.target.value)}
              placeholder="Nouveaux arrivages manga !"
              className="mt-1.5 box-border w-full border border-[#222222] bg-[#1A1A1A] p-[11px] text-[#FFFFFF]"
            />
          </div>
          <div>
            <label htmlFor="campagne-message">Message</label>
            <textarea
              id="campagne-message"
              required
              maxLength={20000}
              rows={9}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Ton message… (sauts de ligne conservés)"
              className="mt-1.5 box-border w-full resize-y border border-[#222222] bg-[#1A1A1A] p-[11px] text-[#FFFFFF]"
            />
          </div>

          {envoiEnCours || termine ? (
            <div aria-live="polite">
              <div className="h-[6px] w-full bg-[#1A1A1A]">
                <div className="h-full bg-[#FF66C4] transition-[width]" style={{ width: `${pourcentage}%` }} />
              </div>
              <p className="mt-2 text-[12px] text-[#BFBFBF]">
                {progres.traites}/{total ?? "?"} traités · {progres.envoyes} envoyé{progres.envoyes > 1 ? "s" : ""}
                {progres.echoues > 0 ? ` · ${progres.echoues} échec${progres.echoues > 1 ? "s" : ""}` : ""}
              </p>
            </div>
          ) : null}

          <div aria-live="polite">
            {erreur ? <p role="alert" className="text-[#FF4444]">{erreur}</p> : null}
            {termine ? (
              <p className={progres.echoues > 0 ? "text-[#F0C040]" : "text-[#4FD080]"}>
                Campagne terminée : {progres.envoyes} email{progres.envoyes > 1 ? "s" : ""} envoyé{progres.envoyes > 1 ? "s" : ""}
                {progres.echoues > 0 ? `, ${progres.echoues} en échec (voir la console serveur).` : "."}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={envoiEnCours || total === null || total === 0}
            className={`border-none p-3 text-[#FFFFFF] ${envoiEnCours ? "cursor-wait bg-[#1A1A1A]" : "cursor-pointer bg-[#80004E]"}`}
          >
            {envoiEnCours ? `Envoi en cours… (${pourcentage} %)` : total === null ? "Chargement…" : `Envoyer à ${total} client${total > 1 ? "s" : ""}`}
          </button>
          {envoiEnCours ? <p className="text-[11px] text-[#666666]">Ne ferme pas cette page pendant l’envoi.</p> : null}
        </div>
      </form>
    </motion.div>
  );
};