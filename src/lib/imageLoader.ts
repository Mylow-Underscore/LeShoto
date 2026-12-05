export function shotoImageLoader({ src, width }: { src: string; width: number }): string {
  const base = src.replace(/-1600\.webp$/, "");
  const optimizedWidth = width <= 480 ? 480 : width <= 960 ? 960 : 1600;
  return `${base}-${optimizedWidth}.webp`;
}
