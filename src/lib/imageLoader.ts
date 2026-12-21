const S3_PUBLIC_PREFIX = (process.env.NEXT_PUBLIC_S3_PUBLIC_URL ?? "").replace(/\/$/, "");

/** URL publique S3 d'un asset statique du site (stocké sous le préfixe site/ du bucket). */
export function siteAssetUrl(path: string): string {
  return `${S3_PUBLIC_PREFIX}/site${path}`;
}

export function shotoImageLoader({ src, width }: { src: string; width: number }): string {
  const base = src.replace(/-1600\.webp$/, "");
  const optimizedWidth = width <= 480 ? 480 : width <= 960 ? 960 : 1600;
  return `${base}-${optimizedWidth}.webp`;
}
