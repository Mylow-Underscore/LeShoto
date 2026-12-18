import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} est requis pour le stockage des couvertures.`);
  return value;
}

export function createS3Client() {
  return new S3Client({
    region: process.env.S3_REGION || "us-east-1",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: true,
    credentials: {
      accessKeyId: requiredEnv("S3_ACCESS_KEY_ID"),
      secretAccessKey: requiredEnv("S3_SECRET_ACCESS_KEY"),
      sessionToken: process.env.S3_SESSION_TOKEN || undefined,
    },
  });
}

export function buildMangaCoverKey(publisher: string, title: string, tome: number): string {
  return `manga/${publisher}/${title}/${tome}.webp`;
}

export function buildPublicCoverUrl(key: string): string {
  const baseUrl = (process.env.S3_PUBLIC_BASE_URL ?? `${process.env.S3_ENDPOINT}/${process.env.S3_BUCKET}`).replace(/\/$/, "");
  return `${baseUrl}/${key}`;
}

export async function getCoverUrl(key: string): Promise<string> {
  if (process.env.S3_USE_PRESIGNED_URL !== "false") {
    return getSignedUrl(
      createS3Client(),
      new GetObjectCommand({ Bucket: requiredEnv("S3_BUCKET"), Key: key }),
      { expiresIn: 3600 },
    );
  }
  return buildPublicCoverUrl(key);
}

export async function uploadMangaCover(key: string, body: Buffer): Promise<string> {
  const client = createS3Client();
  await client.send(new PutObjectCommand({
    Bucket: requiredEnv("S3_BUCKET"),
    Key: key,
    Body: body,
    ContentType: "image/webp",
    CacheControl: "public, max-age=31536000, immutable",
  }));
  return getCoverUrl(key);
}
