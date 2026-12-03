import type { Metadata } from "next";
import HomePage from "@/components/HomePage";
import { BUSINESS, OPENING_HOURS, SITE_URL } from "@/constants/business";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Le Shoto Manga Café — Carcassonne",
  description: BUSINESS.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "/",
    siteName: BUSINESS.name,
    title: "Le Shoto Manga Café — Carcassonne",
    description: "Café manga & anime à Carcassonne. Boissons japonaises, mangas, gaming et boutique.",
  },
  robots: { index: true, follow: true },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CafeOrCoffeeShop",
  name: BUSINESS.name,
  description: BUSINESS.description,
  url: SITE_URL,
  address: {
    "@type": "PostalAddress",
    streetAddress: BUSINESS.streetAddress,
    addressLocality: BUSINESS.city,
    postalCode: BUSINESS.postalCode,
    addressCountry: "FR",
  },
  telephone: BUSINESS.telephone,
  email: BUSINESS.email,
  openingHoursSpecification: OPENING_HOURS.map((schedule) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: schedule.dayOfWeek,
    opens: schedule.opens,
    closes: schedule.closes,
  })),
  sameAs: BUSINESS.socialLinks,
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <HomePage />
    </>
  );
}
