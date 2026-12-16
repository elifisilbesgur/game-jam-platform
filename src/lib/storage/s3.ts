// S3 uyumlu depolama (yerelde RustFS, canlıda herhangi bir S3 servisi).

import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { FileBucket } from "@/generated/prisma/client";

/** Özel dosyalar için verilen bağlantının geçerlilik süresi (saniye). */
export const SIGNED_URL_TTL_SECONDS = 5 * 60;

function config() {
  const required = (name: string) => {
    const value = process.env[name];
    if (!value) throw new Error(`${name} ortam değişkeni tanımlı değil.`);
    return value;
  };
  return {
    endpoint: required("S3_ENDPOINT"),
    region: required("S3_REGION"),
    accessKeyId: required("S3_ACCESS_KEY"),
    secretAccessKey: required("S3_SECRET_KEY"),
    buckets: { PUBLIC: required("S3_BUCKET_PUBLIC"), PRIVATE: required("S3_BUCKET_PRIVATE") },
  };
}

let client: S3Client | null = null;

function s3() {
  if (!client) {
    const c = config();
    client = new S3Client({
      endpoint: c.endpoint,
      region: c.region,
      credentials: { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey },
      // RustFS ve MinIO gibi servisler adresi "endpoint/bucket/anahtar" biçiminde ister.
      forcePathStyle: true,
    });
  }
  return client;
}

export function bucketName(bucket: FileBucket): string {
  return config().buckets[bucket];
}

export async function putObject(bucket: FileBucket, key: string, body: Uint8Array, contentType: string) {
  await s3().send(
    new PutObjectCommand({ Bucket: bucketName(bucket), Key: key, Body: body, ContentType: contentType }),
  );
}

/** Süreli indirme bağlantısı. Bağlantı süresi dolunca dosya açılmaz. */
export async function signedDownloadUrl(
  bucket: FileBucket,
  key: string,
  options: { fileName: string; inline: boolean },
): Promise<string> {
  const disposition = `${options.inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(options.fileName)}`;
  return getSignedUrl(
    s3(),
    new GetObjectCommand({ Bucket: bucketName(bucket), Key: key, ResponseContentDisposition: disposition }),
    { expiresIn: SIGNED_URL_TTL_SECONDS },
  );
}

/** Kovalar yoksa oluşturur (npm run storage:init). */
export async function ensureBuckets(): Promise<string[]> {
  const created: string[] = [];
  for (const bucket of ["PUBLIC", "PRIVATE"] as const) {
    const name = bucketName(bucket);
    try {
      await s3().send(new HeadBucketCommand({ Bucket: name }));
    } catch {
      await s3().send(new CreateBucketCommand({ Bucket: name }));
      created.push(name);
    }
  }
  return created;
}
