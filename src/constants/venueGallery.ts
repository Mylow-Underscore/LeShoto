import { siteAssetUrl } from "@/lib/imageLoader";

export type VenuePhoto = {
  id: string;
  src: string;
  title: string;
  description: string;
  alt: string;
};

export const VENUE_LEAD_PHOTO: VenuePhoto = {
  id: "devanture",
  src: siteAssetUrl("/shoto/optimized/IMG_1640-1600.webp"),
  title: "Bienvenue au Shoto.",
  description: "Devant nos vitrines, tu sais déjà ce qui t’attend : des étagères pleines, une lumière chaude et une équipe prête à te conseiller. Pousse la porte et installe-toi.",
  alt: "Devanture illuminée du Shoto Manga Café avec son enseigne et sa porte d’entrée",
};

export const VENUE_PHOTOS: VenuePhoto[] = [
  {
    id: "bibliotheque",
    src: siteAssetUrl("/shoto/optimized/IMG_1622-1600.webp"),
    title: "La bibliothèque",
    description: "Plus de 2 000 volumes à feuilleter sur place, du shonen au seinen. Choisis ta série, installe-toi et reprends ta lecture là où tu t’étais arrêté.",
    alt: "Allée centrale de la bibliothèque du Shoto bordée d’étagères remplies de mangas",
  },
  {
    id: "rayons",
    src: siteAssetUrl("/shoto/optimized/IMG_1623-1600.webp"),
    title: "Les rayons remplis",
    description: "Des centaines de titres pour retrouver facilement ton prochain shonen, shojo, seinen ou josei. Tu peux aussi nous demander une recommandation.",
    alt: "Rangées d’étagères du Shoto remplies de mangas et décorées de figurines",
  },
  {
    id: "decouverte",
    src: siteAssetUrl("/shoto/optimized/IMG_1621-1600.webp"),
    title: "Le plaisir de découvrir",
    description: "Entre mangas, figurines et curiosités, chaque passage dans les rayons peut révéler une nouvelle série ou un objet à ramener.",
    alt: "Présentoirs de mangas, livres et figurines dans un coin découverte du Shoto",
  },
  {
    id: "salon",
    src: siteAssetUrl("/shoto/optimized/IMG_1626-1600.webp"),
    title: "Le salon",
    description: "Canapés, coussins et étagères à portée de main pour lire, discuter ou simplement souffler. Ici, tu n’es pas pressé.",
    alt: "Canapé et table basse devant les bibliothèques du salon de lecture du Shoto",
  },
  {
    id: "comptoir",
    src: siteAssetUrl("/shoto/optimized/IMG_1633-1600.webp"),
    title: "Le comptoir",
    description: "Espresso, thé japonais, matcha ou granité : ta boisson rejoint ta lecture du moment. Demande aussi nos sélections et nouveautés.",
    alt: "Comptoir coloré du café avec boissons, mangas et décorations japonaises",
  },
  {
    id: "tables",
    src: siteAssetUrl("/shoto/optimized/IMG_1627-1600.webp"),
    title: "Les espaces partagés",
    description: "Une table pour lire, réviser, jouer ou échanger autour d’un manga. Le Shoto est un lieu qu’on habite, pas seulement qu’on traverse.",
    alt: "Tables et chaises dans un espace clair décoré de dessins et de créations des visiteurs",
  },
];
