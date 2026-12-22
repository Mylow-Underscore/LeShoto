import type { Metadata } from "next";
import { Article, ACompleter, ContactLink, LegalShell } from "@/components/legal";

export const metadata: Metadata = {
  title: "Politique de confidentialité — Le Shoto",
  description: "Comment Le Shoto Manga Café collecte, utilise et protège tes données personnelles (RGPD).",
};

export default function ConfidentialitePage() {
  return (
    <LegalShell
      kicker="RGPD & données personnelles"
      title={<>Politique de<br />confidentialité.</>}
      intro={
        <>
          Le Shoto s&apos;engage à protéger tes données personnelles et à ne collecter que ce qui est
          nécessaire au fonctionnement de la boutique et du programme de fidélité. Cette politique
          décrit, en clair, ce que nous collectons, pourquoi, et ce que tu peux faire de tes données.
        </>
      }
    >
      <Article n={1} title="Qui est responsable de tes données ?">
        <p style={{ margin: 0 }}>
          Le Shoto Manga Café — 23 rue Georges Clémenceau, 11000 Carcassonne.{" "}
          <ACompleter>[À COMPLÉTER : raison sociale, forme juridique, SIRET et responsable de publication]</ACompleter>
        </p>
        <p style={{ margin: 0 }}>
          Contact : <ContactLink /> · 06 33 87 09 64.
        </p>
      </Article>

      <Article n={2} title="Quelles données collectons-nous ?">
        <p style={{ margin: 0 }}>
          <strong style={{ color: "#F5F0FF" }}>Ton compte client</strong> : nom et prénom (requis),
          numéro de téléphone et adresse e-mail (facultatifs), ainsi qu&apos;un code de référence généré
          pour te retrouver en boutique.
        </p>
        <p style={{ margin: 0 }}>
          <strong style={{ color: "#F5F0FF" }}>Tes commandes</strong> : articles commandés, montant,
          notes éventuelles et, si tu choisis la livraison à domicile, ton adresse de livraison.
        </p>
        <p style={{ margin: 0 }}>
          <strong style={{ color: "#F5F0FF" }}>Ta fidélité</strong> : points cumulés (1 point par euro
          dépensé) et bons d&apos;achat utilisés.
        </p>
        <p style={{ margin: 0 }}>
          <strong style={{ color: "#F5F0FF" }}>Données techniques</strong> : un cookie de session
          strictement nécessaire au panier et à la connexion (voir article 6).
        </p>
        <p style={{ margin: 0 }}>
          <strong style={{ color: "#F5F0FF" }}>Ce que nous ne collectons pas</strong> : aucune donnée
          bancaire n&apos;est saisie sur le site — le paiement s&apos;effectue via un lien de paiement
          envoyé par e-mail, sur une page de <ACompleter>[À COMPLÉTER : nom du prestataire de paiement]</ACompleter>.
          Nous ne déposons aucun cookie publicitaire ni de traceur d&apos;audience.
        </p>
      </Article>

      <Article n={3} title="Pourquoi ces données sont-elles utilisées ?">
        <p style={{ margin: 0 }}>
          <strong style={{ color: "#F5F0FF" }}>Exécuter tes commandes</strong> (base légale :
          exécution du contrat) : préparer ta commande, t&apos;envoyer le lien de paiement, confirmer
          ton retrait en boutique ou organiser ta livraison.
        </p>
        <p style={{ margin: 0 }}>
          <strong style={{ color: "#F5F0FF" }}>Gérer le programme de fidélité</strong> : cumul et
          utilisation de tes bons d&apos;achat.
        </p>
        <p style={{ margin: 0 }}>
          <strong style={{ color: "#F5F0FF" }}>Te contacter</strong> si nécessaire (base légale :
          intérêt légitime ou consentement) : uniquement au sujet de ta commande ou de ton compte.
        </p>
        <p style={{ margin: 0 }}>
          <strong style={{ color: "#F5F0FF" }}>Obligations légales</strong> : conservation des
          preuves de commande et des pièces comptables.
        </p>
      </Article>

      <Article n={4} title="Combien de temps conservons-nous tes données ?">
        <p style={{ margin: 0 }}>
          Les données de commande sont conservées conformément aux obligations comptables et fiscales
          (dix ans pour les pièces justificatives). Ton compte client et tes données de fidélité sont
          conservés tant que ton compte est actif ; à la demande de suppression (article 5), ils sont
          effacés sous un délai raisonnable.{" "}
          <ACompleter>[À COMPLÉTER : préciser la durée de conservation retenue pour le compte client, ex. 3 ans après la dernière activité]</ACompleter>
        </p>
      </Article>

      <Article n={5} title="Quels sont tes droits ?">
        <p style={{ margin: 0 }}>
          Tu disposes des droits d&apos;<strong style={{ color: "#F5F0FF" }}>accès</strong>,{" "}
          <strong style={{ color: "#F5F0FF" }}>rectification</strong>,{" "}
          <strong style={{ color: "#F5F0FF" }}>effacement</strong>,{" "}
          <strong style={{ color: "#F5F0FF" }}>limitation</strong>,{" "}
          <strong style={{ color: "#F5F0FF" }}>portabilité</strong> et{" "}
          <strong style={{ color: "#F5F0FF" }}>opposition</strong> sur tes données, conformément au
          RGPD.
        </p>
        <p style={{ margin: 0 }}>
          Pour exercer ces droits, écris-nous à <ContactLink /> (en indiquant l&apos;e-mail ou le
          téléphone associés à ton compte). Nous répondons dans un délai d&apos;un mois.
        </p>
        <p style={{ margin: 0 }}>
          Si tu estimes que tes données ne sont pas protégées correctement, tu peux introduire une
          réclamation auprès de la <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer" style={{ color: "#F5F0FF" }}>CNIL</a> (cnil.fr).
        </p>
      </Article>

      <Article n={6} title="Cookies">
        <p style={{ margin: 0 }}>
          Le site utilise un <strong style={{ color: "#F5F0FF" }}>cookie de session</strong> strictement nécessaire : il mémorise ton panier et
          ton état de connexion pendant ta visite. Il ne permet aucune mesure d&apos;audience et n&apos;est
          pas transmis à des tiers. Aucun autre cookie (publicitaire ou de traceur) n&apos;est déposé.
        </p>
      </Article>

      <Article n={7} title="Qui a accès à tes données ?">
        <p style={{ margin: 0 }}>
          Uniquement l&apos;équipe du Shoto et nos prestataires techniques strictement nécessaires :
        </p>
        <p style={{ margin: 0 }}>
          · Hébergement du site : <ACompleter>[À COMPLÉTER : hébergeur / fournisseur VPS]</ACompleter> ;<br />
          · Envoi des e-mails de confirmation : Google (services e-mail) ;<br />
          · Paiement : <ACompleter>[À COMPLÉTER : prestataire de paiement]</ACompleter>.
        </p>
        <p style={{ margin: 0 }}>
          Tes données ne sont <strong style={{ color: "#F5F0FF" }}>jamais vendues</strong> ni louées à des tiers.
        </p>
      </Article>

      <Article n={8} title="Sécurité">
        <p style={{ margin: 0 }}>
          Nous mettons en œuvre les mesures techniques et organisationnelles appropriées pour protéger
          tes données : accès restreints, mots de passe et codes d&apos;administration robustes,
          communications chiffrées. Aucun système n&apos;est totalement infaillible : en cas d&apos;incident
          susceptible d&apos;affecter tes données, nous t&apos;en informerons dans les délais prévus par
          le RGPD.
        </p>
      </Article>

      <Article n={9} title="Mineurs">
        <p style={{ margin: 0 }}>
          Le site s&apos;adresse au public du manga café. Si tu es mineur·e, l&apos;utilisation du site
          et la création d&apos;un compte se font avec l&apos;accord d&apos;un représentant légal.
        </p>
      </Article>

      <Article n={10} title="Évolutions de cette politique">
        <p style={{ margin: 0 }}>
          Cette politique peut être mise à jour pour refléter les évolutions du site ou du droit. La
          version en vigueur est celle publiée sur cette page.
        </p>
        <p style={{ margin: 0, color: "#8B88A8", fontSize: 13 }}>
          Dernière mise à jour : 22 décembre 2026.
        </p>
      </Article>
    </LegalShell>
  );
}