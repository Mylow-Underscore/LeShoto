import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { getCoverUrl } from "../src/lib/mangaCover.ts";

const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 3,
});
const prisma = new PrismaClient({ adapter });
const covers = await prisma.manga.findMany({
  where: { coverStatus: "found" },
  orderBy: { id: "asc" },
  take: Number(process.env.COVER_SYNC_LIMIT) || 10,
});

for (const cover of covers) {
  const coverUrl = await getCoverUrl(cover.coverKey);
  await prisma.manga.update({
    where: { id: cover.id },
    data: { coverUrl },
  });
  console.log(`[URL_UPDATED] ${cover.title} · tome ${cover.tome}`);
}

await prisma.$disconnect();
console.log(JSON.stringify({ updated: covers.length }));
