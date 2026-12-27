// Parça parça yüklemenin imzalı anahtarı. Saf fonksiyonlar; tarayıcı bu dosyayı kullanmaz.
//
// Vercel gibi servisler tek istekte en fazla 4,5 MB kabul eder. Daha büyük formlarda tarayıcı dosyaları
// parçalara böler, parçalar depoda geçici bir yere yazılır; forma dosyanın yerine bu anahtar konur
// (lib/upload-parts.ts) ve sunucu dosyayı işlemden önce yeniden birleştirir (parts.ts).

import { createHmac, timingSafeEqual } from "node:crypto";
import { PART_BYTES } from "@/lib/upload-parts";

/** Yükleme ile formun gönderilmesi arasında geçebilecek süre. */
export const PART_TOKEN_TTL_MS = 60 * 60 * 1000;

/** Tek dosyanın üst sınırı; türe özel daha düşük sınırlar birleştirme sonrasında ayrıca denetlenir. */
export const MAX_PARTED_FILE_BYTES = 25 * 1024 * 1024;

export interface PartedUpload {
  id: string;
  size: number;
}

export const partCount = (size: number) => Math.ceil(size / PART_BYTES);

/** Verilen sıradaki parçanın tam boyutu; sıra geçersizse null. */
export function partSize(size: number, index: number): number | null {
  if (!Number.isInteger(index) || index < 0 || index >= partCount(size)) return null;
  return Math.min(PART_BYTES, size - index * PART_BYTES);
}

const sign = (secret: string, id: string, size: number, expires: number) =>
  createHmac("sha256", secret).update(`upload:${id}:${size}:${expires}`).digest("base64url");

export function createPartToken(secret: string, upload: PartedUpload, now: Date = new Date()): string {
  const expires = Math.floor((now.getTime() + PART_TOKEN_TTL_MS) / 1000);
  return `${upload.id}.${upload.size}.${expires}.${sign(secret, upload.id, upload.size, expires)}`;
}

/** İmza geçersizse ya da süre dolduysa null. */
export function verifyPartToken(secret: string, token: string, now: Date = new Date()): PartedUpload | null {
  const match = /^([0-9a-f-]{36})\.(\d{1,9})\.(\d{1,12})\.([\w-]+)$/.exec(token);
  if (!match) return null;
  const [, id, sizeText, expiresText, signature] = match;
  const size = Number(sizeText);
  const expires = Number(expiresText);
  const expected = Buffer.from(sign(secret, id, size, expires));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return now.getTime() > expires * 1000 ? null : { id, size };
}
