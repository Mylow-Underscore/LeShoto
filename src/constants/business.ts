export const SITE_URL = process.env.NEXT_PUBLIC_URL ?? "https://leshoto-mangacafe.fr";

export const BUSINESS = {
  name: "Le Shoto Manga Café",
  description: "Le Shoto Manga Café — 23 rue Georges Clémenceau, Carcassonne 11000. Cafés, thés japonais, granités, mangas à lire sur place, gaming et boutique exclusive.",
  streetAddress: "23 rue Georges Clémenceau",
  postalCode: "11000",
  city: "Carcassonne",
  telephone: "+33633870964",
  email: "leshotomangashop@gmail.com",
  socialLinks: [
    "https://www.instagram.com/leshoto_mangacafe/",
    "https://www.tiktok.com/@leshoto_mangacafe",
    "https://www.facebook.com/profile.php?id=61586734014038",
  ],
} as const;

export const OPENING_HOURS = [
  {
    label: "Lundi – Vendredi",
    hours: "9h – 20h",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    opens: "09:00",
    closes: "20:00",
  },
  {
    label: "Samedi",
    hours: "10h – 22h",
    dayOfWeek: ["Saturday"],
    opens: "10:00",
    closes: "22:00",
  },
  {
    label: "Dimanche",
    hours: "10h – 18h",
    dayOfWeek: ["Sunday"],
    opens: "10:00",
    closes: "18:00",
  },
] as const;
