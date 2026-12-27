import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => new Map<string, Uint8Array>());
const modified = vi.hoisted(() => new Map<string, Date>());
vi.mock("@/lib/storage/s3", () => ({
  putObject: vi.fn(async (_b: string, key: string, bytes: Uint8Array) => void store.set(key, bytes)),
  getObject: vi.fn(async (_b: string, key: string) => store.get(key) ?? null),
  deleteObject: vi.fn(async (_b: string, key: string) => void store.delete(key)),
  listObjects: vi.fn(async (_b: string, prefix: string) =>
    [...store.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, modifiedAt: modified.get(key) ?? new Date() })),
  ),
}));

import vercel from "../../vercel.json";
import { directDatabaseUrl } from "../../scripts/direct-database-url";
import { createPartToken, partCount, partSize, PART_TOKEN_TTL_MS, verifyPartToken } from "@/lib/storage/part-token";
import { purgeStaleParts, restorePartedFiles, savePart, startPartedUpload } from "@/lib/storage/parts";
import { DIRECT_FORM_BYTES, PART_BYTES, partedValue, parsePartedValue } from "@/lib/upload-parts";
import { requestKind } from "@/lib/request-limit";

const VERCEL_BODY_LIMIT = 4.5 * 1000 * 1000;
const ID = "3f0c8a52-1111-4222-8333-444455556666";

/** Her baytı konumundan belli olan içerik: sıra karışırsa test yakalar. */
const content = (size: number) => Uint8Array.from({ length: size }, (_, i) => (i * 31 + (i >> 12)) % 251);

async function upload(bytes: Uint8Array) {
  const token = startPartedUpload(bytes.length);
  for (let i = 0; i < partCount(bytes.length); i += 1) {
    expect(await savePart(token, i, bytes.slice(i * PART_BYTES, (i + 1) * PART_BYTES))).toBe(true);
  }
  return token;
}

beforeEach(() => {
  store.clear();
  modified.clear();
});

describe("parça anahtarı", () => {
  it("geçerli anahtar kabul edilir; değiştirilen, başka sırla imzalanan ve süresi dolan reddedilir", () => {
    const now = new Date("2026-12-27T12:00:00Z");
    const token = createPartToken("sir", { id: ID, size: 9_000_000 }, now);
    expect(verifyPartToken("sir", token, now)).toEqual({ id: ID, size: 9_000_000 });
    expect(verifyPartToken("baska", token, now)).toBeNull();
    expect(verifyPartToken("sir", token.replace("9000000", "9000001"), now)).toBeNull();
    expect(verifyPartToken("sir", token, new Date(now.getTime() + PART_TOKEN_TTL_MS + 1000))).toBeNull();
    expect(verifyPartToken("sir", "", now)).toBeNull();
  });

  it("parçalar Vercel'in istek sınırına sığar ve boyutları dosyayı tam kapsar", () => {
    expect(PART_BYTES).toBeLessThan(VERCEL_BODY_LIMIT);
    expect(DIRECT_FORM_BYTES).toBeLessThan(VERCEL_BODY_LIMIT);
    const size = 2 * PART_BYTES + 5;
    expect([0, 1, 2].map((i) => partSize(size, i))).toEqual([PART_BYTES, PART_BYTES, 5]);
    expect(partSize(size, 3)).toBeNull();
    expect(partSize(size, -1)).toBeNull();
    expect(partSize(size, NaN)).toBeNull();
  });

  it("parçalar yazma sınırını tüketmez", () => {
    expect(requestKind("PUT", "/api/yukleme", new Headers())).toBe("api");
    expect(requestKind("POST", "/api/yukleme", new Headers())).toBe("write");
  });
});

describe("dosyanın birleştirilmesi", () => {
  it("dosya baytı baytına aynı döner, adı korunur, parçalar silinir", async () => {
    const bytes = content(2 * PART_BYTES + 123);
    const form = new FormData();
    form.set("note", "ilk sürüm");
    form.set("zip", partedValue(await upload(bytes), "oyun: güncel.zip"));
    await restorePartedFiles(form);
    const file = form.get("zip") as File;
    expect(file.name).toBe("oyun: güncel.zip");
    expect(Buffer.compare(Buffer.from(await file.arrayBuffer()), Buffer.from(bytes))).toBe(0);
    expect(form.get("note")).toBe("ilk sürüm");
    expect(store.size).toBe(0);
  });

  it("küçük dosyaya ve sıradan metne dokunmaz", async () => {
    const form = new FormData();
    const file = new File(["a"], "a.txt");
    form.set("file", file);
    form.set("caption", "parca: 1");
    await restorePartedFiles(form);
    expect(await (form.get("file") as File).text()).toBe("a");
    expect(form.get("caption")).toBe("parca: 1");
    expect(parsePartedValue("parca: 1")).toBeNull();
  });

  it("başarısız, eksik ya da uydurma yükleme alan hatası verir", async () => {
    const token = startPartedUpload(PART_BYTES + 10);
    await savePart(token, 0, content(PART_BYTES));
    for (const value of [partedValue("", "a.zip"), partedValue(token, "a.zip"), partedValue(`${ID}.5.9999999999.sahte`, "a.zip")]) {
      const form = new FormData();
      form.set("zip", value);
      await expect(restorePartedFiles(form)).rejects.toMatchObject({ fieldErrors: { zip: ["Dosya yüklenemedi."] } });
    }
  });

  it("yanlış boyutta ya da sırada parça yazılmaz", async () => {
    const token = startPartedUpload(PART_BYTES + 10);
    expect(await savePart(token, 0, content(10))).toBe(false);
    expect(await savePart(token, 2, content(10))).toBe(false);
    expect(await savePart("sahte", 0, content(10))).toBe(false);
    expect(store.size).toBe(0);
  });

  it("bir günden eski artık parçalar temizlenir, yeniler kalır", async () => {
    store.set("gecici/eski/0", content(1));
    store.set("gecici/yeni/0", content(1));
    modified.set("gecici/eski/0", new Date(Date.now() - 25 * 60 * 60 * 1000));
    expect(await purgeStaleParts()).toBe(1);
    expect([...store.keys()]).toEqual(["gecici/yeni/0"]);
  });
});

describe("Vercel ayarları", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("yalnızca main yayınlanır, zamanlayıcı ücretsiz planın günde bir sınırına uyar", () => {
    expect(vercel.git.deploymentEnabled).toEqual({ "**": false, main: true });
    expect(vercel.crons).toHaveLength(1);
    expect(vercel.crons[0].schedule).toMatch(/^\d+ \d+ \* \* \*$/);
  });

  it("migrasyon Neon'un havuzsuz adresini kullanır, başka adres değişmez", () => {
    expect(directDatabaseUrl("postgresql://u:p-pooler@ep-a-b-1-pooler.c-2.eu-central-1.aws.neon.tech/db?sslmode=require")).toBe(
      "postgresql://u:p-pooler@ep-a-b-1.c-2.eu-central-1.aws.neon.tech/db?sslmode=require",
    );
    const local = "postgresql://gamejam:gamejam_dev@localhost:5432/gamejam";
    expect(directDatabaseUrl(local)).toBe(local);
  });
});
