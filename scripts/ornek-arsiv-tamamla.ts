// Tek seferlik: yayındaki örnek oyunları ve 2025 arşivini günceller (scripts/vercel-build.ts çağırır).
// Kayıt silmez; yalnızca örnek veriyle gelen kayıtlara dokunur. İkinci çalıştırmada hiçbir şey eklemez.

import "dotenv/config";
import { createHash } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { strToU8 } from "fflate";
import { seedArchiveApplications, seedArchivePhotos } from "../prisma/demo-archive";
import { FIREFLY_GAME_JS, gameHtml, LIGHTHOUSE_GAME_JS } from "../prisma/demo-content";
import { ARCHIVE_PHOTOS, renderDemoPhoto } from "../prisma/demo-photos";
import { PrismaClient } from "../src/generated/prisma/client";
import { getObject, putGameObject, putObject } from "../src/lib/storage/s3";
import { contentTypeFor } from "../src/modules/games/html5";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

/** js boşsa yalnızca sayfa (index.html) yenilenir. */
const GAMES = [
  { slug: "uykusuz-golge", title: "Uykusuz Gölge", js: null },
  { slug: "ates-bocegi-nobeti", title: "Ateş Böceği Nöbeti", js: FIREFLY_GAME_JS },
  { slug: "fener-bekcisi", title: "Fener Bekçisi", js: LIGHTHOUSE_GAME_JS },
];

async function main() {
  const past = await prisma.event.findFirst({ where: { slug: "ilk-kivilcim-2025", contactEmail: "studyo@gamejam.local" } });
  const organizer = await prisma.user.findUnique({ where: { email: "organizator@gamejam.local" } });
  if (!past || !organizer) return console.log("Örnek arşiv yok; güncelleme gerekmiyor.");

  // Oyun sürümünün kaydı kilitlidir ve değişmez; yalnızca örnek sürümün depodaki dosyaları yenilenir.
  for (const game of GAMES) {
    const versions = await prisma.gameVersion.findMany({
      where: { game: { slug: game.slug, title: game.title }, kind: "HTML5", zipFileId: null, storagePrefix: { not: null } },
    });
    for (const v of versions) {
      await putGameObject(`${v.storagePrefix}/index.html`, strToU8(gameHtml(game.title)), contentTypeFor("index.html"));
      if (game.js) await putGameObject(`${v.storagePrefix}/game.js`, strToU8(game.js), contentTypeFor("game.js"));
    }
    console.log(`${game.slug}: ${versions.length} sürüm`);
  }

  const sample = await prisma.fileObject.findFirst({ where: { originalName: "ornek-transkript.pdf", deletedAt: null }, orderBy: { createdAt: "asc" } });
  const transcript = sample && (await getObject(sample.bucket, sample.storageKey));
  if (!transcript) throw new Error("Örnek transkript bulunamadı.");
  await seedArchiveApplications(prisma, past.id, organizer.id, transcript);

  // Düz renkli eski fotoğraf yenisiyle değişir; eski dosya depoda kalır.
  const [cup] = ARCHIVE_PHOTOS;
  const old = await prisma.mediaPost.findFirst({ where: { eventId: past.id, caption: cup.title }, include: { file: true } });
  if (old) {
    const bytes = await renderDemoPhoto(cup);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (old.file.sha256 !== sha256) {
      const storageKey = `image/demo/${sha256.slice(0, 16)}-${Date.now()}.jpg`;
      await putObject("PRIVATE", storageKey, bytes, "image/jpeg");
      await prisma.$transaction([
        prisma.fileObject.update({ where: { id: old.file.id }, data: { storageKey, sizeBytes: bytes.length, sha256 } }),
        // Küçük kopya eski görseldendi; zamanlanmış iş yenisini üretir.
        prisma.mediaPost.update({ where: { id: old.id }, data: { thumbFileId: null } }),
      ]);
    }
  }
  await seedArchivePhotos(prisma, past.id, organizer.id);
  console.log("Örnek arşiv güncellendi.", {
    basvuru: await prisma.application.count({ where: { eventId: past.id } }),
    fotograf: await prisma.mediaPost.count({ where: { eventId: past.id } }),
  });
}

main()
  .catch((err) => {
    console.error("Örnek arşiv güncellenemedi:", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
