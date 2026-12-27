// Parça parça yüklenen dosyaların sunucu tarafı: parçayı geçici yere yazma, formda birleştirme, artıkları silme.

import { randomUUID } from "node:crypto";
import { ValidationError } from "@/lib/errors";
import { MAX_FORM_FILES_BYTES } from "@/lib/upload-progress";
import { parsePartedValue } from "@/lib/upload-parts";
import { gameTokenSecret } from "@/modules/games/token";
import { createPartToken, partCount, partSize, verifyPartToken, type PartedUpload } from "./part-token";
import { deleteObject, getObject, listObjects, putObject } from "./s3";

const TEMP_PREFIX = "gecici/";
const partKey = (id: string, index: number) => `${TEMP_PREFIX}${id}/${index}`;

export function startPartedUpload(size: number): string {
  return createPartToken(gameTokenSecret(), { id: randomUUID(), size });
}

/** Parçayı yazar; anahtar, sıra ya da boyut uymuyorsa false döner. */
export async function savePart(token: string, index: number, bytes: Uint8Array): Promise<boolean> {
  const upload = verifyPartToken(gameTokenSecret(), token);
  if (!upload || partSize(upload.size, index) !== bytes.length) return false;
  await putObject("PRIVATE", partKey(upload.id, index), bytes, "application/octet-stream");
  return true;
}

async function joinParts(upload: PartedUpload): Promise<Uint8Array<ArrayBuffer> | null> {
  const parts = await Promise.all(Array.from({ length: partCount(upload.size) }, (_, i) => getObject("PRIVATE", partKey(upload.id, i))));
  const bytes = new Uint8Array(upload.size);
  let offset = 0;
  for (const [i, part] of parts.entries()) {
    if (!part || part.length !== partSize(upload.size, i)) return null;
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}

/**
 * Formda anahtarla temsil edilen dosyaları gerçek dosyaya çevirir. Dosya alan her server action, formu
 * okumadan önce bunu çağırır; küçük dosyalar formda zaten dosya olarak geldiği için onlara dokunulmaz.
 * Tür, imza, kota ve virüs denetimleri değişmez: birleşen dosya storeUpload'dan geçer.
 */
export async function restorePartedFiles(formData: FormData): Promise<void> {
  let total = 0;
  for (const [name, value] of [...formData.entries()]) {
    const parted = typeof value === "string" ? parsePartedValue(value) : null;
    if (!parted) continue;
    const fail = () => new ValidationError("Dosya yüklenemedi. Lütfen yeniden deneyin.", { [name]: ["Dosya yüklenemedi."] });
    const upload = verifyPartToken(gameTokenSecret(), parted.token);
    if (!upload) throw fail();
    total += upload.size;
    if (total > MAX_FORM_FILES_BYTES) throw fail();
    let bytes: Uint8Array<ArrayBuffer> | null = null;
    try {
      bytes = await joinParts(upload);
    } catch (err) {
      console.error("Parçalar okunamadı:", err);
    }
    if (!bytes) throw fail();
    formData.set(name, new File([bytes], parted.fileName));
    // Silinemeyen parça kalırsa zamanlanmış iş temizler.
    await Promise.allSettled(Array.from({ length: partCount(upload.size) }, (_, i) => deleteObject("PRIVATE", partKey(upload.id, i))));
  }
}

/** Formu gönderilmeden bırakılmış yüklemelerin parçalarını siler (zamanlanmış iş). Anahtar 1 saat geçerlidir. */
export async function purgeStaleParts(now: Date = new Date()): Promise<number> {
  try {
    const limit = now.getTime() - 24 * 60 * 60 * 1000;
    const stale = (await listObjects("PRIVATE", TEMP_PREFIX)).filter((o) => o.modifiedAt.getTime() < limit);
    for (const { key } of stale) await deleteObject("PRIVATE", key);
    return stale.length;
  } catch (err) {
    console.error("Geçici parçalar silinemedi:", err);
    return 0;
  }
}
