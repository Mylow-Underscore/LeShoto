import type { Metadata } from "next";
import { Article, ACompleter, ContactLink, LegalShell } from "@/components/legal";

export const metadata: Metadata = {
  title: "Conditions générales de vente — Le Shoto",
  description: "Conditions générales de vente et d'utilisation du site et de la boutique du Shoto Manga Café.",
};

export default function ConditionsPage() {
  return (
    <LegalShell
      kicker="Boutique en ligne"
      title={<>Conditions générales<br />de vente.</>}
      intro={
        <>
          Les présentes conditions régissent la vente de produits via le site du Shoto Manga Café,
          ainsi que l&apos;utilisation du site. Toute commande implique l&apos;acceptation pleine et
          entière de ces conditions.
        </>
      }
    >
      <Article n={1} title="Le vendeur">
        <p style={{ margin: 0 }}>
          Le Shoto Manga Café — 23 rue Georges Clémenceau, 11000 Carcassonne · 06 33 87 09 64 ·{" "}
          <ContactLink />.{" "}
          <ACompleter>[À COMPLÉTER : forme juridique, capital, SIRET, TVA intracommunautaire et directeur de la publication]</ACompleter>
        </p>
      </Article>

      <Article n={2} title="Utilisation du site">
        <p style={{ margin: 0 }}>
          Le site est accessible gratuitement à tout disposer d&apos;une connexion Internet. Les
          informations (produits, prix, stock) sont aussi précises que possible mais peuvent comporter
          des erreurs : le seul élément contractuel est le prix affiché au moment de la confirmation de
          ta commande. Tu t&apos;engages à utiliser le site de manière loyale, sans tentative de
          fraude ou de perturbation du service.
        </p>
      </Article>

      <Article n={3} title="Nos produits">
        <p style={{ margin: 0 }}>
          Le Shoto propose à la vente : mangas (à l&apos;unité, par tome), coques personnalisées,
          figurines et goodies. Les visuels presentés sont donnés à titre indicatif ; les coques
          personnalisées sont réalisées d&apos;après l&apos;image ou la description que tu nous transmets
          lors de la commande.
        </p>
      </Article>

      <Article n={4} title="Prix">
        <p style={{ margin: 0 }}>
          Les prix sont indiqués en euros, toutes taxes comprises.{" "}
          <ACompleter>[À COMPLÉTER : taux et mentions de TVA]</ACompleter>{" "}
          Les prix peuvent être modifiés à tout moment ; seul le prix affiché lors de la confirmation
          de ta commande est due. Les frais de livraison éventuels sont indiqués avant validation.
        </p>
      </Article>

      <Article n={5} title="Commandes">
        <p style={{ margin: 0 }}>
          Tu peux commander depuis le site (création d&apos;un compte client requise : nom, prénom et
          code de référence) ou directement en boutique. Les commandes en ligne sont disponibles dans
          la limite des stocks : si un article commandé devient introuvable, nous t&apos;en informons
          par e-mail et la partie concernée est annulée et remboursée.
        </p>
        <p style={{ margin: 0 }}>
          Tu reçois un e-mail de confirmation reprenant le détail de ta commande. Ta commande est
          considérée comme confirmée après encaissement du paiement.
        </p>
      </Article>

      <Article n={6} title="Paiement">
        <p style={{ margin: 0 }}>
          Le paiement s&apos;effectue via un <strong style={{ color: "#F5F0FF" }}>lien de paiement sécurisé</strong>{" "}
          envoyé par e-mail après validation de la commande, opéré par{" "}
          <ACompleter>[À COMPLÉTER : prestataire de paiement]</ACompleter>. Aucune donnée bancaire
          n&apos;est saisie ni conservée sur le site du Shoto. Le retrait en boutique ou l&apos;envoi de
          ta commande interveniront après confirmation du paiement.
        </p>
      </Article>

      <Article n={7} title="Retrait et livraison">
        <p style={{ margin: 0 }}>
          <strong style={{ color: "#F5F0FF" }}>Retrait en boutique</strong> : 23 rue Georges Clémenceau,
          11000 Carcassonne — du lundi au vendredi 9h–20h, samedi 9h–22h, dimanche 9h–18h.
        </p>
        <p style={{ margin: 0 }}>
          <strong style={{ color: "#F5F0FF" }}>Livraison à domicile</strong> : en option, sur demande
          lors de la commande (adresse de livraison alors requise). Les frais de livraison sont à la
          charge de l&apos;acheteur ; les modalités (transporteur, délai, tarif) sont convenues par
          e-mail en réponse à ta confirmation. Les délais de livraison sont donnés à titre indicatif.
        </p>
      </Article>

      <Article n={8} title="Droit de rétractation">
        <p style={{ margin: 0 }}>
          Conformément à la réglementation française et européenne, tu disposes d&apos;un délai de
          <strong style={{ color: "#F5F0FF" }}> quatorze (14) jours calendaires</strong> à compter de
          la réception de ta commande pour te rétracter, sans justification ni frais (hors frais de
          retour éventuels), en nous contactant par e-mail.
        </p>
        <p style={{ margin: 0 }}>
          Ce droit ne s&apos;applique pas aux <strong style={{ color: "#F5F0FF" }}>produits personnalisés</strong>{" "}
          (coques réalisées à tes motifs : exception prévue par l&apos;article L221-28 du Code de la
          consommation) ni aux produits descellés d&apos;un emballage d&apos;origine scellé pour des
          raisons d&apos;hygiène ou de protection. Les achats effectués directement en boutique ne
          relèvent pas du droit de rétractation légal ; les échanges sont traités à titre commercial.
        </p>
        <p style={{ margin: 0 }}>
          Les remboursements sont effectués par le moyen de paiement d&apos;origine, dans les délais
          légaux (quatorze jours à compter de la réception de ta rétractation ou du produit retourné).
        </p>
      </Article>

      <Article n={9} title="Garanties et service après-vente">
        <p style={{ margin: 0 }}>
          Tous nos produits bénéficient de la garantie légale de conformité (produits neufs,
          conformes à la description) et de la garantie contre les vices cachés. En cas de produit
          défectueux ou non conforme, écris-nous à <ContactLink /> : nous procédons à un échange ou à
          un remboursement après vérification.
        </p>
      </Article>

      <Article n={10} title="Programme de fidélité">
        <p style={{ margin: 0 }}>
          Tes achats en boutique ou en ligne permettent de cumuler des points :{" "}
          <strong style={{ color: "#F5F0FF" }}>1 point par euro dépensé</strong>. À partir de{" "}
          <strong style={{ color: "#F5F0FF" }}>1 000 points</strong>, tu obtiens un{" "}
          <strong style={{ color: "#F5F0FF" }}>bon d&apos;achat de 10 €</strong>, à présenter sous forme
          de code en caisse. Les points sont personnels, incessibles et non échangeables contre des
          espèces. Le Shoto se réserve le droit de faire évoluer ou de solder le programme, avec un
          préavis raisonnable.{" "}
          <ACompleter>[À COMPLÉTER : éventuelle date d&apos;expiration des points]</ACompleter>
        </p>
      </Article>

      <Article n={11} title="Responsabilité">
        <p style={{ margin: 0 }}>
          Le Shoto ne saurait être tenu responsable des erreurs d&apos;approvisionnement, des
          indisponibilités temporaires du site, ni des cas de force majeure retardant ou empêchant
          l&apos;exécution d&apos;une commande.
        </p>
      </Article>

      <Article n={12} title="Médiation de la consommation">
        <p style={{ margin: 0 }}>
          Conformément à l&apos;article L611-1 du Code de la consommation, en cas de litige, tu peux
          saisir gratuitement un médiateur de la consommation :{" "}
          <ACompleter>[À COMPLÉTER : nom et coordonnées du médiateur compétent]</ACompleter>.
          Tu peux également recourir à la plateforme européenne de règlement en ligne des litiges :{" "}
          <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer" style={{ color: "#F5F0FF" }}>ec.europa.eu/consumers/odr</a>.
        </p>
      </Article>

      <Article n={13} title="Droit applicable">
        <p style={{ margin: 0 }}>
          Les présentes conditions sont soumises au droit français. En cas de litige non résolu à
          l&apos;amiable, les tribunaux français seront seuls compétents.
        </p>
        <p style={{ margin: 0, color: "#8B88A8", fontSize: 13 }}>
          Dernière mise à jour : 22 décembre 2026.
        </p>
      </Article>
    </LegalShell>
  );
}