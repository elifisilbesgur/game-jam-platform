// Tek seferlik: yayındaki sitede yüklü eski örnek veriyi yeni içerikle günceller (scripts/vercel-build.ts çağırır).
// Kayıt silmez. Yalnızca örnek verinin ilk hâliyle birebir aynı kalan alanları değiştirir; elle değiştirilen
// alanlara ve sonradan eklenen kayıtlara dokunmaz. Eski örnek etkinlikler yoksa hiçbir şey yapmaz.

import "dotenv/config";
import { createHash } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { strToU8, zipSync } from "fflate";
import { demoPhoto, FIREFLY_GAME_JS, gameHtml, LIGHTHOUSE_GAME_JS, SHADOW_GAME_JS } from "../prisma/demo-content";
import { PrismaClient } from "../src/generated/prisma/client";
import { putObject } from "../src/lib/storage/s3";
import { extractHtml5Game } from "../src/modules/games/extract";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

/** Etkinlik adresleri: eski → yeni. */
const SLUGS: [string, string][] = [
  ["kamp-2027-bahar", "piksel-kampi-2027"],
  ["jam-2026-guz", "gece-vardiyasi-2026"],
  ["jam-2025", "ilk-kivilcim-2025"],
];

/** Metinler: eski → yeni. Yalnızca alanın tamamı eski metne eşitse değişir. */
const TEXTS: [string, string][] = [
  ["Oyun Geliştirme Kampı 2027 Bahar", "Piksel Kampı 2027"],
  ["Game Jam 2026 Güz", "Gece Vardiyası Jam 2026"],
  ["Game Jam 2025", "İlk Kıvılcım Jam 2025"],
  ["Programcı ve tasarımcıların birlikte oyun geliştirdiği eğitim kampı ve Game Jam.", "İki haftalık eğitim, ardından 48 saatlik jam. Fikri olan programcılarla çizgisi olan tasarımcılar aynı takımda buluşuyor."],
  ["Güz dönemi kampı: eğitimler tamamlandı, takımlar yarışıyor.", "Kampüs uyurken stüdyonun ışıkları açık: eğitimler bitti, takımlar oyunlarını yetiştiriyor."],
  ["Tamamlanmış etkinlik; arşiv sayfası için örnek.", "Stüdyonun ilk jam'i. Takımlar, oyunlar, kazananlar ve fotoğraflar bu rafta saklanıyor."],
  ["gamejam@gamejam.local", "studyo@gamejam.local"],
  ["Takımlar etkinlik süresince birlikte çalışır.\nOyunlar yarışma aşaması bitmeden teslim edilmelidir.\nHazır oyun şablonu kullanılabilir; kullanılan varlıkların kaynağı belirtilmelidir.", "Oyunun fikri jam başladıktan sonra doğar; önceden hazırlanmış oyun getirilmez.\nHazır görsel, ses ve kod parçası serbesttir; kaynağını oyun sayfasına yazın.\nSon sürümü süre dolmadan yükleyin. Süre bitince teslim ekranı kapanır.\nTakımdan ayrılacaksanız organizatöre haber verin; yeriniz yeniden düzenlenir."],
  ["Demo Teknoloji A.Ş.", "Mavi Fener Yazılım (örnek)"],
  ["Demo Oyun Stüdyosu", "Zeytindalı Atölyesi (örnek)"],
  ["Kimler başvurabilir?", "Takımım yok, tek başıma başvurabilir miyim?"],
  ["Üniversitemizin öğrenci e-posta adresine sahip tüm öğrenciler başvurabilir.", "Evet, herkes tek başına başvurur. Takımlar eğitimlerden sonra programcı ve tasarımcı dengesi gözetilerek kurulur."],
  ["Oyun geliştirme deneyimi gerekli mi?", "Hiç oyun yapmadım, zorlanır mıyım?"],
  ["Hayır. Eğitim aşamasında temel konular anlatılır.", "Eğitimler sıfırdan başlar ve her oturumda birlikte küçük bir parça yapılır. Merak etmeniz yeterli."],
  ["Oyun geliştirmeyi öğrenmek ve bir takımla oyun çıkarmak istiyorum.", "Defterimde biriken oyun fikirlerinden birini bir takımla bitirmek istiyorum."],
  ["Takımla oyun geliştirmek istiyorum.", "Bir oyunu baştan sona bitirmenin nasıl bir şey olduğunu görmek istiyorum."],
  ["Oyun motoruna giriş: Godot", "Godot ile ilk sahnen"],
  ["2D sanat ve sprite hazırlama", "Piksel piksel: 2D karakter çizimi"],
  ["Oyun tasarımı ve seviye kurgusu", "Oyuncuyu merakta bırakmak: seviye tasarımı"],
  ["Ek atölye: oyunu yayına hazırlama", "Gece atölyesi: oyunu yayına hazırlama"],
  ["Uygulamalı oturum; bilgisayarınızı getirin.", "Dinlemekten çok yaptığımız bir oturum. Bilgisayarınızı ve şarj aletinizi unutmayın."],
  ["Unity ile hızlı prototipleme", "Kâğıttan ekrana: bir günde prototip"],
  ["Piksel Korsanları", "Gece Kuşları"],
  ["Bug Avcıları", "Sıcak Çikolata"],
  ["Kayıp Sprite", "Üçüncü Vardiya"],
  ["Tek Tık Stüdyo", "Kıyı Ekibi"],
  ["Yavaş Çekim", "Kum Saati"],
  ["https://github.com/ornek-takim/dongu-oyunu", "https://github.com/ornek-takim/uykusuz-golge"],
  ["1. gün: fikir belli oldu", "İlk gece: bekçi ve gölgesi"],
  ["Temayı zaman döngüsü üzerine kurduk. Oyuncu her öldüğünde bir önceki denemesinin gölgesiyle birlikte oynuyor.", "Temadan yola çıkıp boş bir müzede nöbet tutan bekçiyi seçtik. Gölgesi iki saniye geriden geliyor ve bazı kapıları yalnızca o açabiliyor."],
  ["Karakter hareketi ve zıplama", "Bekçinin yürüyüşü ve gölge gecikmesi"],
  ["Ana karakter sprite'ları", "Bekçi ve müze çizimleri"],
  ["Döngüler", "Saat 03.00"],
  ["Tekrar eden bir şey oyununuzun merkezinde olsun: zaman, mevsim, hayat ya da bir hata.", "Herkes uyurken olup biten bir şey oyununuzun merkezinde olsun."],
  ["Sınırlar", "Yarım kalan"],
  ["Tek tuş", "Tek ışık"],
  ["Oyun yalnızca tek bir tuşla oynanmalı.", "Ekranda yalnızca bir ışık kaynağı olabilir; oyun onun etrafında dönmeli."],
  ["zaman döngüsü", "uykusuz müze"],
  ["#FF8800", "#38BDF8"],
  ["Gölge Döngüsü", "Uykusuz Gölge"],
  ["golge-dongusu", "uykusuz-golge"],
  ["Her denemende bir önceki denemenin gölgesiyle birlikte oynadığın bir bulmaca-platform oyunu.", "Gece bekçisiyle gölgesinin iki saniye arayla dolaştığı, kapıları birlikte açtıkları bir müze bulmacası."],
  ["Bulmaca / platform", "Bulmaca"],
  ["Ok tuşlarıyla hareket et. Gölgen 2 saniye önceki konumunu izler.", "Ok tuşlarıyla yürü. Gölgen iki saniye önce durduğun yerden geçer."],
  ["bug-avi", "ates-bocegi-nobeti"],
  ["Bug Avı", "Ateş Böceği Nöbeti"],
  ["Kodun içinde saklanan hataları zamana karşı yakaladığın hızlı bir arcade oyunu.", "Gece yarısı kavanozdan kaçan ateş böceklerini gün doğmadan topladığın, otuz saniyelik bir nöbet."],
  ["Fareyle hataların üzerine tıkla; her döngüde hız artar.", "Işığı gördüğün yere tıkla. Yakaladıkça böcekler hızlanır; telefonda dokunarak da oynanır."],
  ["Arcade", "Refleks"],
  ["tek-tik-kahraman", "fener-bekcisi"],
  ["Tek Tık Kahraman", "Fener Bekçisi"],
  ["Yalnızca boşluk tuşuyla oynanan, ritim tabanlı bir macera oyunu.", "Denizi tarayan ışık tam geminin üstündeyken boşluğa basıp kayalara çarpmasını önlediğin bir zamanlama oyunu."],
  ["Ritim", "Zamanlama"],
  ["Game Jam başladı!", "Vardiya başladı!"],
  ["Tema açıklandı. Takım çalışma alanınızdan görev panosunu kullanmayı ve devlog yazmayı unutmayın.", "Tema çalışma alanınızda. Görevleri panoya dağıtın, her gecenin sonunda devlog'a birkaç satır bırakın."],
  ["Jüri sunumları", "Üç dakikada oyununu anlat"],
  ["Teslimden sonra her takım 3 dakikalık bir sunum yapacak.", "Teslimden sonra her takım oyununu jüriye üç dakikada gösterecek. Sunum sırası çalışma alanında duyurulur."],
  ["Jam 1. gün", "İlk vardiya"],
  ["Açılış konuşması", "Stüdyonun kapıları açıldı"],
  ["Takımlar iş başında", "Ekranlar hâlâ açık"],
  ["Gece kodlaması", "Kahve molası"],
  ["Ödül töreni 2025", "İlk kupa sahibini buldu"],
  ["Harika bir enerji var!", "Saat üç buçuk ve kimse uyumuyor, tebrikler!"],
];

/** Kişiler: e-posta, eski ad, yeni ad. */
const PEOPLE: [string, string, string][] = [
  ["organizator@gamejam.local", "Demo Organizatör", "Defne Akın"],
  ["egitmen@gamejam.local", "Demo Eğitmen", "Onur Tekin"],
  ["yardimci@gamejam.local", "Demo Yardımcı Eğitmen", "Pelin Uçar"],
  ["juri@gamejam.local", "Demo Jüri", "Cem Sarıca"],
  ["katilimci@ogr.gamejam.local", "Demo Katılımcı", "Kaan Ersoy"],
  ["basvuru@ogr.gamejam.local", "Demo Başvuru Sahibi", "Buse Yalın"],
  ["yeni@gamejam.local", "Demo Yeni Hesap", "Tuna Berk"],
  ["jam1@ogr.gamejam.local", "Arda Yılmaz", "Yağız Toprak"],
  ["jam2@ogr.gamejam.local", "Zeynep Kaya", "Naz Erdem"],
  ["jam3@ogr.gamejam.local", "Mert Demir", "Umut Karaca"],
  ["jam4@ogr.gamejam.local", "Elif Şahin", "Sude Yener"],
  ["jam5@ogr.gamejam.local", "Can Öztürk", "Bora Güneş"],
  ["jam6@ogr.gamejam.local", "Deniz Aydın", "Ilgın Soylu"],
  ["jam7@ogr.gamejam.local", "Burak Arslan", "Emir Kılıç"],
  ["jam8@ogr.gamejam.local", "Selin Koç", "Melis Aydemir"],
  ["jam9@ogr.gamejam.local", "Ece Polat", "Derin Tan"],
  ["jam10@ogr.gamejam.local", "Kerem Çelik", "Alp Sezer"],
  ["jam11@ogr.gamejam.local", "İrem Aksoy", "Nehir Duman"],
  ["aday1@ogr.gamejam.local", "Deniz Aydın", "Ada Korkut"],
  ["aday2@ogr.gamejam.local", "Ece Kaya", "Berk Olgun"],
  ["aday3@ogr.gamejam.local", "Mert Şahin", "Hazal Ateş"],
  ["aday4@ogr.gamejam.local", "Zeynep Arslan", "Doruk Işık"],
  ["aday5@ogr.gamejam.local", "Can Yıldız", "Lara Çetin"],
  ["aday6@ogr.gamejam.local", "Elif Demir", "Mira Soysal"],
];

/** Örnek metinlerin bulunduğu alanlar ve kaydın hangi etkinliğe ait olduğunu veren ifade. */
const COLUMNS: { table: string; columns: string[]; event: string }[] = [
  { table: "Event", columns: ["name", "description", "contactEmail", "rules"], event: `t."id"` },
  ...[
    { table: "EventSponsor", columns: ["name"] },
    { table: "EventFaq", columns: ["question", "answer"] },
    { table: "Application", columns: ["motivation"] },
    { table: "TrainingSession", columns: ["title", "description"] },
    { table: "Team", columns: ["name", "githubUrl"] },
    { table: "JamTheme", columns: ["title", "description"] },
    { table: "CreativeInput", columns: ["value"] },
    { table: "Game", columns: ["slug", "title", "description", "genre", "howToPlay", "githubUrl"] },
    { table: "Announcement", columns: ["title", "body"] },
    { table: "Notification", columns: ["title", "body"] },
    { table: "MediaAlbum", columns: ["name"] },
    { table: "MediaPost", columns: ["caption"] },
  ].map((c) => ({ ...c, event: `t."eventId"` })),
  ...["Devlog", "TeamTask"].map((table) => ({
    table,
    columns: table === "Devlog" ? ["title", "body"] : ["title"],
    event: `(SELECT "eventId" FROM "Team" WHERE "id" = t."teamId")`,
  })),
  { table: "MediaComment", columns: ["body"], event: `(SELECT "eventId" FROM "MediaPost" WHERE "id" = t."postId")` },
];

const GAMES = [
  { slug: "golge-dongusu", title: "Uykusuz Gölge", js: SHADOW_GAME_JS },
  { slug: "bug-avi", title: "Ateş Böceği Nöbeti", js: FIREFLY_GAME_JS },
  { slug: "tek-tik-kahraman", title: "Fener Bekçisi", js: LIGHTHOUSE_GAME_JS },
];

const OLD_LAYOUT = ["hero", "countdown", "about", "trainers", "sponsors", "faq"];
const NEW_LAYOUT = ["hero", "countdown", "about", "timeline", "organizers", "trainers", "sponsors", "faq"];

async function main() {
  const events = await prisma.event.findMany({
    where: { slug: { in: SLUGS.map(([old]) => old) }, contactEmail: "gamejam@gamejam.local" },
    include: { activeTheme: true },
  });
  if (events.length === 0) return console.log("Eski örnek veri yok; güncelleme gerekmiyor.");
  const eventIds = events.map((e) => e.id);
  const textOf = new Map(TEXTS);

  // 1) Yeni dosyalar yeni anahtarlarla yüklenir; eskiler yerinde kalır. Yükleme yarıda kalırsa veritabanı değişmemiş olur.
  const games = await prisma.game.findMany({
    where: { slug: { in: GAMES.map((g) => g.slug) }, eventId: { in: eventIds } },
    include: { versions: { orderBy: { number: "asc" } } },
  });
  const versionUpdates: { id: string; storagePrefix: string; entryPath: string; fileCount: number; totalBytes: number }[] = [];
  for (const game of games) {
    const next = GAMES.find((g) => g.slug === game.slug)!;
    for (const v of game.versions) {
      // Yalnızca örnek verinin kendi sürümleri; sonradan yüklenen zip'e dokunulmaz.
      if (v.zipFileId || (v.linkUrl && !v.linkUrl.startsWith("https://example.com/"))) continue;
      const zip = zipSync({ "index.html": strToU8(gameHtml(next.title)), "game.js": strToU8(next.js) });
      versionUpdates.push({ id: v.id, ...(await extractHtml5Game(zip)) });
    }
  }
  const colors: Record<string, string> = {
    "Açılış konuşması": "#0F766E",
    "Takımlar iş başında": "#7C3AED",
    "Gece kodlaması": "#1E293B",
    "Ödül töreni 2025": "#1D4ED8",
  };
  const photos = await prisma.mediaPost.findMany({
    where: { eventId: { in: eventIds }, caption: { in: Object.keys(colors) }, file: { storageKey: { startsWith: "image/demo/" } } },
    select: { caption: true, fileId: true },
  });
  const photoUpdates: { id: string; storageKey: string; sizeBytes: number; sha256: string }[] = [];
  for (const p of photos) {
    if (!p.fileId) continue;
    const bytes = await demoPhoto(textOf.get(p.caption)!, colors[p.caption]);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const storageKey = `image/demo/${sha256.slice(0, 16)}-${Date.now()}.jpg`;
    await putObject("PRIVATE", storageKey, bytes, "image/jpeg");
    photoUpdates.push({ id: p.fileId, storageKey, sizeBytes: bytes.length, sha256 });
  }

  // 2) Bütün kayıtlar tek işlemde değişir: ya hepsi ya hiçbiri.
  const counts: Record<string, number> = {};
  await prisma.$transaction(
    async (tx) => {
      for (const { table, columns, event } of COLUMNS) {
        for (const column of columns) {
          counts[`${table}.${column}`] = await tx.$executeRawUnsafe(
            `UPDATE "${table}" t SET "${column}" = p.new FROM unnest($1::text[], $2::text[]) AS p(old, new)
             WHERE t."${column}" = p.old AND ${event} = ANY($3::text[])`,
            TEXTS.map(([o]) => o),
            TEXTS.map(([, n]) => n),
            eventIds,
          );
        }
      }
      await tx.game.updateMany({
        where: { slug: "fener-bekcisi", eventId: { in: eventIds }, engine: "Unity" },
        data: {
          engine: "Saf JavaScript (canvas)",
          technologies: "HTML5, Canvas API",
          howToPlay: "Işık geminin üstüne geldiğinde boşluk tuşuna bas ya da ekrana dokun. Üç gemi kayalara çarparsa fener söner.",
        },
      });

      for (const [email, oldName, name] of PEOPLE) {
        await tx.user.updateMany({ where: { email, name: oldName }, data: { name } });
        await tx.application.updateMany({ where: { email, fullName: oldName, eventId: { in: eventIds } }, data: { fullName: name } });
      }
      // Takım dağıtım geçmişindeki adlar.
      for (const run of await tx.teamGenerationRun.findMany({ where: { eventId: { in: eventIds } } })) {
        let json = JSON.stringify(run.result);
        for (const [email, oldName, name] of PEOPLE) {
          if (email.startsWith("jam") || email.startsWith("katilimci")) json = json.replaceAll(JSON.stringify(oldName), JSON.stringify(name));
        }
        await tx.teamGenerationRun.update({ where: { id: run.id }, data: { result: JSON.parse(json) } });
      }

      for (const e of events) {
        const slug = SLUGS.find(([old]) => old === e.slug)![1];
        await tx.event.update({ where: { id: e.id }, data: { slug } });
        await tx.$executeRaw`UPDATE "Notification" SET "link" = replace("link", ${`/${e.slug}`}, ${`/${slug}`}) WHERE "eventId" = ${e.id} AND "link" LIKE ${`%/${e.slug}%`}`;
        await tx.$executeRaw`UPDATE "EmailMessage" SET "text" = replace("text", ${`/${e.slug}`}, ${`/${slug}`}), "html" = replace("html", ${`/${e.slug}`}, ${`/${slug}`}) WHERE "eventId" = ${e.id} AND "status" <> 'SENT'`;

        if ((await tx.eventFaq.count({ where: { eventId: e.id } })) === 2) {
          await tx.eventFaq.create({
            data: {
              eventId: e.id,
              question: "Geceyi kampüste geçirebilir miyim?",
              answer: "Evet. Jam boyunca laboratuvarlar açık kalır, gece ikramı olur. İsteyen evinden de çalışabilir.",
              order: 2,
            },
          });
        }

        // Takvim ve Organizatörler bölümleri: tema sürümleri değişmediği için yeni sürüm olarak yayınlanır.
        const theme = e.activeTheme;
        if (theme && JSON.stringify(theme.homeLayout) === JSON.stringify(OLD_LAYOUT)) {
          const last = await tx.eventTheme.aggregate({ where: { eventId: e.id }, _max: { version: true } });
          const created = await tx.eventTheme.create({
            data: {
              eventId: e.id,
              version: (last._max.version ?? 0) + 1,
              primaryColor: theme.primaryColor,
              secondaryColor: theme.secondaryColor,
              fontFamily: theme.fontFamily,
              logoFileId: theme.logoFileId,
              coverFileId: theme.coverFileId,
              backgroundFileId: theme.backgroundFileId,
              createdById: theme.createdById,
              homeLayout: NEW_LAYOUT,
              publishedAt: new Date(),
            },
          });
          await tx.event.update({ where: { id: e.id }, data: { activeThemeId: created.id } });
        }
      }

      for (const { id, ...data } of photoUpdates) {
        await tx.fileObject.update({ where: { id }, data });
        // Küçük kopya eski görselden üretilmişti; zamanlanmış iş yenisini üretir.
        await tx.mediaPost.updateMany({ where: { fileId: id }, data: { thumbFileId: null } });
      }
      // Belge PDF'leri yeni adlarla yeniden üretilsin (iptal edilmiş olanlar hariç); belge numaraları aynı kalır.
      await tx.certificate.updateMany({
        where: { eventId: { in: eventIds }, status: "ISSUED", user: { email: { in: PEOPLE.map(([email]) => email) } } },
        data: { status: "PENDING", fileId: null, attempts: 0 },
      });

      // Teslim edilen sürümler veritabanında kilitlidir. Kilit yalnızca bu işlem içinde ve yalnızca örnek sürümler için açılır.
      await tx.$executeRaw`ALTER TABLE "GameVersion" DISABLE TRIGGER game_version_guard_trigger`;
      for (const { id, ...data } of versionUpdates) {
        await tx.gameVersion.update({ where: { id }, data: { ...data, kind: "HTML5", linkUrl: null } });
      }
      await tx.$executeRaw`ALTER TABLE "GameVersion" ENABLE TRIGGER game_version_guard_trigger`;
    },
    { timeout: 120_000, maxWait: 20_000 },
  );
  console.log("Örnek veri yenilendi:", { ...counts, oyunSurumu: versionUpdates.length, fotograf: photoUpdates.length });
}

main()
  .catch((err) => {
    // Veritabanı eski hâlinde kalır ve derleme durur; böylece yarım güncellenmiş bir sürüm yayına çıkmaz.
    console.error("Örnek veri yenilenemedi:", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
