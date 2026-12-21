import Image from "next/image";
import { shotoImageLoader } from "@/lib/imageLoader";
import type { BoutiqueCatalogItem } from "@/types/boutique";

export function CatalogImage({ item }: { item: BoutiqueCatalogItem }) {
  // Les assets statiques (URLs S3) passent par le loader pour les variantes ;
  // les couvertures manga (/api/boutique/cover) sont déjà une URL finale.
  if (!item.image.startsWith("/api/")) {
    return (
      <Image
        loader={shotoImageLoader}
        src={item.image}
        alt={item.imageAlt}
        fill
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
        className="object-cover"
      />
    );
  }

  return (
    <Image
      src={item.image}
      alt={item.imageAlt}
      fill
      unoptimized
      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
      className="object-cover"
    />
  );
}