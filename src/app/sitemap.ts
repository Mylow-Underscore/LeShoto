import type { MetadataRoute } from "next";
import { SITE_URL } from "@/constants/business";

const baseUrl = SITE_URL.replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return [
    { url: `${baseUrl}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/menu`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/boutique`, lastModified, changeFrequency: "weekly", priority: 0.8 },
  ];
}
