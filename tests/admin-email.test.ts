import { describe, expect, it } from "vitest";
import { extraireDestinataires } from "@/app/api/admin/email/route";
import { messageEnHtml } from "@/lib/mailer";

describe("campagne email admin", () => {
  it("ne garde que les adresses valides, sans doublon", () => {
    const clients = [
      { email: "jean@exemple.fr", nom_Prenom: "Jean Test" },
      { email: null, nom_Prenom: "Sans Email" },
      { email: "", nom_Prenom: "Vide" },
      { email: "pas-valide", nom_Prenom: "Invalide" },
      { email: "JEAN@exemple.fr", nom_Prenom: "Jean Doublon" },
      { email: "  marie@exemple.fr  ", nom_Prenom: "Marie Espaces" },
    ];

    expect(extraireDestinataires(clients)).toEqual([
      { email: "jean@exemple.fr", nom: "Jean Test" },
      { email: "marie@exemple.fr", nom: "Marie Espaces" },
    ]);
  });

  it("échappe le message et préserve les sauts de ligne", () => {
    expect(messageEnHtml("Salut <b>toi</b>\r\n+ligne \"guillemets\"")).toBe(
      "Salut &lt;b&gt;toi&lt;/b&gt;<br>+ligne &quot;guillemets&quot;",
    );
  });
});