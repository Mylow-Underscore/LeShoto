import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import sharp from "sharp";
import { findMangaCover } from "../src/lib/coverSearch.ts";
import { buildMangaCoverKey, uploadMangaCover } from "../src/lib/mangaCover.ts";

const LIMIT = Number(process.env.COVER_SYNC_LIMIT) || 10;
const DELAY_MS = Number(process.env.COVER_SYNC_DELAY_MS) || 150;
const STATUSES = (process.env.COVER_SYNC_STATUSES ?? "pending")
  .split(",")
  .map((status) => status.trim())
  .filter((status) => ["pending", "not_found", "error", "found"].includes(status));
const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 3,
});
const prisma = new PrismaClient({ adapter });
const results = { found: 0, notFound: 0, errors: 0 };

function sanitizeError(error) {
  const message = error instanceof Error ? error.message : String(error);
  return [process.env.S3_ACCESS_KEY_ID, process.env.S3_SECRET_ACCESS_KEY, process.env.S3_SESSION_TOKEN]
    .filter(Boolean)
    .reduce((text, value) => text.replaceAll(value, "***"), message);
}

for (const manga of await prisma.manga.findMany({
  where: { coverStatus: { in: STATUSES } },
  orderBy: { id: "asc" },
  take: LIMIT,
})) {
  try {
    const cover = await findMangaCover(manga.title);

    if (!cover) {
      await prisma.manga.update({
        where: { id: manga.id },
        data: { coverStatus: "not_found", coverCheckedAt: new Date() },
      });
      results.notFound += 1;
      console.log(`[NOT_FOUND] ${manga.title} · tome ${manga.tome}`);
      continue;
    }

    const response = await fetch(cover.imageUrl, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`Image HTTP ${response.status}`);
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.startsWith("image/")) throw new Error(`Type de contenu invalide: ${contentType}`);

    const source = Buffer.from(await response.arrayBuffer());
    const webp = await sharp(source)
      .resize({ width: 600, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    const key = buildMangaCoverKey(manga.publisher, manga.title, manga.tome);
    const coverUrl = await uploadMangaCover(key, webp);

    await prisma.manga.update({
      where: { id: manga.id },
      data: {
        coverKey: key,
        coverUrl,
        coverSource: cover.source,
        coverStatus: "found",
        coverCheckedAt: new Date(),
      },
    });
    results.found += 1;
    console.log(`[FOUND] ${manga.title} · tome ${manga.tome} (${cover.source})`);
  } catch (error) {
    await prisma.manga.update({
      where: { id: manga.id },
      data: { coverStatus: "error", coverCheckedAt: new Date() },
    });
    results.errors += 1;
    console.error(`[ERROR] ${manga.title} · tome ${manga.tome}: ${sanitizeError(error)}`);
  }

  await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
}

await prisma.$disconnect();
console.log(JSON.stringify({ ...results, processed: LIMIT }));
