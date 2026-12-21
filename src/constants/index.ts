import { siteAssetUrl } from "@/lib/imageLoader";

export const COLORS = {
  black: "#0A0A0F",
  deepInk: "#12121A",
  panel: "#1A1A26",
  accent: "#FF66C4",
  gold: "#F0C040",
  white: "#F5F0FF",
  muted: "#8B88A8",
  border: "#2A2A40",
};

export const NAV_LINKS = [
  { label: "Accueil", targetId: "hero", href: "/" },
  { label: "Concept", targetId: "concept", href: "/#concept" },
  { label: "Menu", targetId: "menu", href: "/#menu" },
  { label: "Boutique", targetId: "produits", href: "/boutique" },
  { label: "Le lieu", targetId: "le-lieu", href: "/#le-lieu" },
  { label: "Infos", targetId: "infos", href: "/#infos" },
];

export const NAV_LINKS_MOBILE = [
  { label: "Accueil", targetId: "hero", href: "/" },
  { label: "Concept", targetId: "conceptmobile", href: "/#conceptmobile" },
  { label: "Menu", targetId: "menu", href: "/#menu" },
  { label: "Boutique", targetId: "produits", href: "/boutique" },
  { label: "Le lieu", targetId: "le-lieu", href: "/#le-lieu" },
  { label: "Infos", targetId: "infosmobile", href: "/#infosmobile" },
];

export const MENU_ITEMS = [
  { cat: "Boissons Chaudes", items: [
    { name: "Espresso", price: "1,70€", desc: "Ristretto, court ou allongé" },
    { name: "Café allongé", price: "2,00€", desc: "Extraction douce, saveur équilibrée" },
    { name: "Café Double", price: "2,20€", desc: "Double shot d'espresso intense" },
    { name: "Latté", price: "4,00€", desc: "Espresso & lait chaud velouté" },
    { name: "Cappuccino", price: "3,80€", desc: "Espresso, lait & mousse crémeuse" },
    { name: "Thé, Infusion", price: "3,00€", desc: "Sélection de thés et infusions au choix" },
    { name: "Chocolat", price: "4,00€", desc: "Chocolat chaud riche & gourmand" },
    { name: "Supplément Lait ou Chantilly", price: "+0,50€", desc: "Ajout de chantilly sur vos boissons" },
  ]},
  { cat: "Boissons Froides", items: [
    { name: "Soda", price: "1,50€", desc: "Classique & rafraîchissant" },
    { name: "Bouteille d'Eau", price: "1,00€", desc: "Eau minérale fraîche" },
    { name: "Eau Pétillante", price: "1,80€", desc: "Eau gazeuse légère & pétillante" },
    { name: "Matcha", price: "4,00€", desc: "Boisson à base de poudre de matcha" },
    { name: "Ramune", price: "4,00€", desc: "Boisson pétillante japonaise" },
    { name: "Petit Slushi(Granité)", price: "2,50€", desc: "Granité rafraîchissant" },
    { name: "Moyen Slushi(Granité)", price: "3,50€", desc: "Granité rafraîchissant" },
    { name: "Grand Slushi(Granité)", price: "4,00€", desc: "Granité rafraîchissant" },
  ]},
  { cat: "Snacks", items: [
    { name: "Pocky", price: "3,80€", desc: "Bâtonnets chocolatés japonais, croquants et partagés" },
    { name: "Mochi", price: "4,00€", desc: "Douceur moelleuse au cœur fondant, saveurs variées" },
    { name: "Mini KitKat", price: "1,00€", desc: "Petit plaisir croustillant, parfait avec un café" },
    { name: "Barres Chocolat", price: "1,50€", desc: "Assortiment de tablettes gourmandes, intense et onctueux" },
  ]},
];

export const UNIVERS_PANELS_DATA = [
  { num: "01", title: "Bibliothèque", sub: "Manga", text: "2000+ volumes. Shonen, shojo, seinen, josei. Chaque genre a son étagère. Tu lis, on recharge.", image: siteAssetUrl("/boutique/optimized/WA0007-1600.webp"), bg: "linear-gradient(160deg, #12030a 0%, #310a25 100%)", accent: "#a14f7e" },
  { num: "02", title: "Goodies", sub: "& Accessoires", text: "Porte-clés, tote bags, stickers, mugs et petits objets à ramener. De quoi garder ton univers préféré avec toi.", image: siteAssetUrl("/boutique/optimized/WA0055-1600.webp"), bg: "linear-gradient(160deg, #0a0a1a 0%, #0d102a 100%)", accent: "#5B8EFF" },
  { num: "03", title: "Figurines", sub: "& Collections", text: "Vitrines, séries limitées et personnages cultes. Une sélection qui évolue avec les arrivages et les envies de collection.", image: siteAssetUrl("/boutique/optimized/WA0039-1600.webp"), bg: "linear-gradient(160deg, #2a0a2a 0%, #7c1d72 100%)", accent: "#C58CFF" },
];

export const POINTS_BON = 1000;
export const VALEUR_BON = 10;