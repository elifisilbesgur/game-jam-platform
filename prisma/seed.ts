// Geliştirme ve demo için örnek veri. Tamamen sentetiktir, gerçek öğrenci verisi içermez.
// Kaç kez çalıştırılırsa çalıştırılsın aynı kayıtları ikinci kez eklemez (upsert).

import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  type EventPhaseType,
  type EventRole,
  type EventStatus,
} from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { DEFAULT_SCORING_CONFIG } from "../src/modules/applications/scoring/types";
import { createHash } from "node:crypto";
import { putObject } from "../src/lib/storage/s3";
import { strToU8, zipSync } from "fflate";
import { extractHtml5Game } from "../src/modules/games/extract";
import { seedArchiveApplications, seedArchivePhotos } from "./demo-archive";
import { demoPhoto, FIREFLY_GAME_JS, gameHtml, LIGHTHOUSE_GAME_JS, SHADOW_GAME_JS } from "./demo-content";
import { generateTeams, seededRng, type Candidate } from "../src/modules/teams/rules";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

/** Bugünden n gün sonrası (negatifse öncesi). Tarihler seed'in çalıştığı güne göre ayarlanır. */
const days = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

// ── Fakülte ve bölümler ─────────────────────────────────────────

const faculties: Record<string, string[]> = {
  "Mühendislik Fakültesi": [
    "Bilgisayar Mühendisliği",
    "Elektrik-Elektronik Mühendisliği",
    "Endüstri Mühendisliği",
  ],
  "Fen-Edebiyat Fakültesi": ["Matematik", "Fizik"],
  "Mimarlık Fakültesi": ["Mimarlık"],
};

async function seedFaculties() {
  for (const [facultyName, departments] of Object.entries(faculties)) {
    const faculty = await prisma.faculty.upsert({
      where: { name: facultyName },
      update: {},
      create: { name: facultyName },
    });
    for (const name of departments) {
      await prisma.department.upsert({
        where: { facultyId_name: { facultyId: faculty.id, name } },
        update: {},
        create: { name, facultyId: faculty.id },
      });
    }
  }
}

// ── Demo hesaplar ───────────────────────────────────────────────

const demoUsers = [
  { key: "admin", email: "admin@gamejam.local", name: "Sistem Yöneticisi", isSystemAdmin: true },
  { key: "organizer", email: "organizator@gamejam.local", name: "Defne Akın" },
  { key: "instructor", email: "egitmen@gamejam.local", name: "Onur Tekin" },
  { key: "assistant", email: "yardimci@gamejam.local", name: "Pelin Uçar" },
  { key: "jury", email: "juri@gamejam.local", name: "Cem Sarıca" },
  {
    key: "participant",
    email: "katilimci@ogr.gamejam.local",
    name: "Kaan Ersoy",
    studentNumber: "202700001",
  },
  {
    key: "applicant",
    email: "basvuru@ogr.gamejam.local",
    name: "Buse Yalın",
    studentNumber: "202700002",
  },
  // İlk girişte şifresini değiştirmek zorunda olan hesap (zorunlu şifre değişikliğini göstermek için).
  { key: "newcomer", email: "yeni@gamejam.local", name: "Tuna Berk", mustChangePassword: true },
] as const;

type DemoKey = (typeof demoUsers)[number]["key"];

async function seedUsers(): Promise<Record<DemoKey, string>> {
  // Demo şifresi .env içindeki DEMO_PASSWORD'den okunur; yoksa yerel geliştirme için varsayılan kullanılır.
  const password = process.env.DEMO_PASSWORD ?? "GameJam-Demo-2027";
  const passwordHash = await hashPassword(password);

  const ids = {} as Record<DemoKey, string>;
  for (const u of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        name: u.name,
        passwordHash,
        emailVerifiedAt: new Date(),
        isSystemAdmin: "isSystemAdmin" in u ? u.isSystemAdmin : false,
        studentNumber: "studentNumber" in u ? u.studentNumber : null,
        mustChangePassword: "mustChangePassword" in u ? u.mustChangePassword : false,
      },
    });
    ids[u.key] = user.id;
  }
  return ids;
}

// ── Etkinlikler ─────────────────────────────────────────────────

interface DemoEvent {
  slug: string;
  name: string;
  year: number;
  status: EventStatus;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  phases: Record<EventPhaseType, [number, number]>;
  roles: [DemoKey, EventRole][];
}

const demoEvents: DemoEvent[] = [
  {
    // Başvuru aşamasında olan etkinlik
    slug: "piksel-kampi-2027",
    name: "Piksel Kampı 2027",
    year: 2027,
    status: "PUBLISHED",
    description: "İki haftalık eğitim, ardından 48 saatlik jam. Fikri olan programcılarla çizgisi olan tasarımcılar aynı takımda buluşuyor.",
    primaryColor: "#6D28D9",
    secondaryColor: "#F59E0B",
    // Tarihler örnek verinin yüklendiği güne göredir. Canlı sitede her durumdan bir etkinlik uzun süre
    // görülebilsin diye başvuru 30 gün açık kalır.
    phases: {
      APPLICATION: [-7, 30],
      TRAINING: [37, 51],
      COMPETITION: [52, 54],
      RESULTS: [56, 56],
    },
    roles: [
      ["organizer", "ORGANIZER"],
      ["applicant", "APPLICANT"],
    ],
  },
  {
    // Yarışma aşamasında olan etkinlik
    slug: "gece-vardiyasi-2026",
    name: "Gece Vardiyası Jam 2026",
    year: 2026,
    status: "PUBLISHED",
    description: "Kampüs uyurken stüdyonun ışıkları açık: eğitimler bitti, takımlar oyunlarını yetiştiriyor.",
    primaryColor: "#0F766E",
    secondaryColor: "#E11D48",
    phases: {
      APPLICATION: [-60, -40],
      TRAINING: [-30, -5],
      // Aynı nedenle yarışma da 30 gün sürer; gerçek bir jam 2–3 gündür.
      COMPETITION: [-1, 30],
      RESULTS: [32, 32],
    },
    roles: [
      ["organizer", "ORGANIZER"],
      ["instructor", "INSTRUCTOR"],
      ["assistant", "ASSISTANT_INSTRUCTOR"],
      ["jury", "JURY"],
      ["participant", "PARTICIPANT"],
    ],
  },
  {
    // Tamamlanmış ve arşivlenmiş etkinlik
    slug: "ilk-kivilcim-2025",
    name: "İlk Kıvılcım Jam 2025",
    year: 2025,
    status: "ARCHIVED",
    description: "Stüdyonun ilk jam'i. Takımlar, oyunlar, kazananlar ve fotoğraflar bu rafta saklanıyor.",
    primaryColor: "#1D4ED8",
    secondaryColor: "#FACC15",
    phases: {
      APPLICATION: [-400, -380],
      TRAINING: [-370, -350],
      COMPETITION: [-345, -343],
      RESULTS: [-340, -340],
    },
    roles: [
      ["organizer", "ORGANIZER"],
      ["instructor", "INSTRUCTOR"],
      ["jury", "JURY"],
      ["participant", "PARTICIPANT"],
    ],
  },
];

async function seedEvents(users: Record<DemoKey, string>) {
  for (const e of demoEvents) {
    const event = await prisma.event.upsert({
      where: { slug: e.slug },
      update: {},
      create: {
        slug: e.slug,
        name: e.name,
        year: e.year,
        status: e.status,
        description: e.description,
        location: "Balıkesir Üniversitesi Çağış Yerleşkesi",
        contactEmail: "studyo@gamejam.local",
        rules:
          "Oyunun fikri jam başladıktan sonra doğar; önceden hazırlanmış oyun getirilmez.\nHazır görsel, ses ve kod parçası serbesttir; kaynağını oyun sayfasına yazın.\nSon sürümü süre dolmadan yükleyin. Süre bitince teslim ekranı kapanır.\nTakımdan ayrılacaksanız organizatöre haber verin; yeriniz yeniden düzenlenir.",
        archivedAt: e.status === "ARCHIVED" ? days(-330) : null,
      },
    });

    await prisma.eventSettings.upsert({
      where: { eventId: event.id },
      update: {},
      create: {
        eventId: event.id,
        // Canlıda gerçek öğrenci adresleri de başvurabilsin diye virgülle ayrılmış ek alan adları verilebilir.
        allowedEmailDomain: process.env.SEED_STUDENT_DOMAINS || "ogr.gamejam.local",
        scoringWeights: DEFAULT_SCORING_CONFIG.weights,
      },
    });

    for (const [type, [start, end]] of Object.entries(e.phases) as [
      EventPhaseType,
      [number, number],
    ][]) {
      await prisma.eventPhase.upsert({
        where: { eventId_type: { eventId: event.id, type } },
        update: {},
        create: { eventId: event.id, type, startsAt: days(start), endsAt: days(end) },
      });
    }

    const theme = await prisma.eventTheme.upsert({
      where: { eventId_version: { eventId: event.id, version: 1 } },
      update: {},
      create: {
        eventId: event.id,
        version: 1,
        primaryColor: e.primaryColor,
        secondaryColor: e.secondaryColor,
        fontFamily: "Inter",
        homeLayout: ["hero", "countdown", "about", "timeline", "organizers", "trainers", "sponsors", "faq"],
        createdById: users.organizer,
        publishedAt: new Date(),
      },
    });
    if (event.activeThemeId === null) {
      await prisma.event.update({ where: { id: event.id }, data: { activeThemeId: theme.id } });
    }

    if ((await prisma.eventSponsor.count({ where: { eventId: event.id } })) === 0) {
      await prisma.eventSponsor.createMany({
        data: [
          { eventId: event.id, name: "Mavi Fener Yazılım (örnek)", url: "https://example.com", tier: "Ana sponsor", order: 0 },
          { eventId: event.id, name: "Zeytindalı Atölyesi (örnek)", tier: "Destekçi", order: 1 },
        ],
      });
    }
    if ((await prisma.eventFaq.count({ where: { eventId: event.id } })) === 0) {
      await prisma.eventFaq.createMany({
        data: [
          {
            eventId: event.id,
            question: "Takımım yok, tek başıma başvurabilir miyim?",
            answer: "Evet, herkes tek başına başvurur. Takımlar eğitimlerden sonra programcı ve tasarımcı dengesi gözetilerek kurulur.",
            order: 0,
          },
          {
            eventId: event.id,
            question: "Hiç oyun yapmadım, zorlanır mıyım?",
            answer: "Eğitimler sıfırdan başlar ve her oturumda birlikte küçük bir parça yapılır. Merak etmeniz yeterli.",
            order: 1,
          },
          {
            eventId: event.id,
            question: "Geceyi kampüste geçirebilir miyim?",
            answer: "Evet. Jam boyunca laboratuvarlar açık kalır, gece ikramı olur. İsteyen evinden de çalışabilir.",
            order: 2,
          },
        ],
      });
    }

    if ((await prisma.applicationFormField.count({ where: { eventId: event.id } })) === 0) {
      await prisma.applicationFormField.createMany({
        data: [
          {
            eventId: event.id,
            label: "Kendi dizüstü bilgisayarınızı getirebilecek misiniz?",
            type: "SELECT",
            required: true,
            options: ["Evet", "Hayır"],
            order: 0,
          },
          {
            eventId: event.id,
            label: "Birlikte takım olmak istediğiniz biri var mı?",
            type: "TEXT",
            required: false,
            order: 1,
          },
        ],
      });
    }

    for (const [userKey, role] of e.roles) {
      await prisma.eventRoleAssignment.upsert({
        where: { eventId_userId_role: { eventId: event.id, userId: users[userKey], role } },
        update: {},
        create: { eventId: event.id, userId: users[userKey], role, createdById: users.admin },
      });
    }
  }
}

// ── Örnek başvurular (değerlendirme ve seçim ekranlarını denemek için) ──

/** Geçerli, tek sayfalık küçük bir PDF. */
const DEMO_PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);

const demoApplicants = [
  { n: 1, name: "Ada Korkut", category: "PROGRAMMER", grade: 2, gpa: 3.4, github: "torvalds", rubric: [4, 4, 4, 5] },
  { n: 2, name: "Berk Olgun", category: "PROGRAMMER", grade: 3, gpa: 3.1, github: null, rubric: [3, 5, 3, 4] },
  { n: 3, name: "Hazal Ateş", category: "PROGRAMMER", grade: 4, gpa: 2.8, github: null, rubric: [2, 3, 4, 3] },
  { n: 4, name: "Doruk Işık", category: "PROGRAMMER", grade: 1, gpa: 3.7, github: null, rubric: [3, 2, 3, 4] },
  { n: 5, name: "Lara Çetin", category: "DESIGNER", grade: 2, gpa: 3.0, github: null, rubric: [5, 4, 4, 4] },
  { n: 6, name: "Mira Soysal", category: "DESIGNER", grade: 3, gpa: 2.9, github: null, rubric: [4, 3, 3, 5] },
] as const;

async function seedApplications(users: Record<DemoKey, string>) {
  const event = await prisma.event.findUniqueOrThrow({ where: { slug: "piksel-kampi-2027" } });
  if ((await prisma.application.count({ where: { eventId: event.id } })) > 0) return;

  try {
    await putObject("PRIVATE", "transcript/demo/ornek-transkript.pdf", DEMO_PDF, "application/pdf");
  } catch {
    console.warn("Depolamaya ulaşılamadı; örnek başvurular eklenmedi. (npm run storage:init sonrası seed'i tekrar çalıştırın)");
    return;
  }

  const departments = await prisma.department.findMany({ orderBy: { name: "asc" } });
  const passwordHash = await hashPassword(process.env.DEMO_PASSWORD ?? "GameJam-Demo-2027");
  const pastEvent = await prisma.event.findUniqueOrThrow({ where: { slug: "ilk-kivilcim-2025" } });

  for (const a of demoApplicants) {
    const email = `aday${a.n}@ogr.gamejam.local`;
    const studentNumber = `20270010${a.n}`;
    // 1–3 numaralı adayların önceden hesabı var; diğerleri hesapsız başvurdu, hesapları kabulde açılır (madde 05).
    const user =
      a.n <= 3
        ? await prisma.user.upsert({
            where: { email },
            update: {},
            create: { email, name: a.name, passwordHash, emailVerifiedAt: new Date(), studentNumber },
          })
        : null;
    const file = await prisma.fileObject.create({
      data: {
        bucket: "PRIVATE",
        storageKey: `transcript/demo/${a.n}-${Date.now()}.pdf`,
        originalName: "ornek-transkript.pdf",
        mimeType: "application/pdf",
        sizeBytes: DEMO_PDF.length,
        sha256: createHash("sha256").update(DEMO_PDF).digest("hex"),
        uploadedById: user?.id,
        eventId: event.id,
      },
    });
    // Tüm örnek dosyalar aynı PDF'i gösterir.
    await putObject("PRIVATE", file.storageKey, DEMO_PDF, "application/pdf");
    const department = departments[a.n % departments.length];
    const application = await prisma.application.create({
      data: {
        eventId: event.id,
        userId: user?.id,
        email,
        category: a.category,
        fullName: a.name,
        studentNumber,
        phone: `0555000000${a.n}`,
        facultyId: department.facultyId,
        departmentId: department.id,
        grade: a.grade,
        gpa: a.gpa,
        githubUrl: a.github ? `https://github.com/${a.github}` : null,
        motivation: "Defterimde biriken oyun fikirlerinden birini bir takımla bitirmek istiyorum.",
        transcriptFileId: file.id,
      },
    });
    if (user) {
      await prisma.eventRoleAssignment.upsert({
        where: { eventId_userId_role: { eventId: event.id, userId: user.id, role: "APPLICANT" } },
        update: {},
        create: { eventId: event.id, userId: user.id, role: "APPLICANT" },
      });
    }
    const [portfolio, experience, tech, motivation] = a.rubric;
    await prisma.applicationReview.create({
      data: { applicationId: application.id, reviewerId: users.organizer, portfolio, experience, tech, motivation },
    });

    // 3 numaralı aday geçen yıl reddedilmişti: "önceki ret" bonusunu gösterir (kabul testi 03).
    if (a.n === 3 && user) {
      const pastFile = await prisma.fileObject.create({
        data: {
          bucket: "PRIVATE",
          storageKey: `transcript/demo/past-${Date.now()}.pdf`,
          originalName: "eski-transkript.pdf",
          mimeType: "application/pdf",
          sizeBytes: DEMO_PDF.length,
          sha256: createHash("sha256").update(DEMO_PDF).digest("hex"),
          uploadedById: user.id,
          eventId: pastEvent.id,
        },
      });
      await prisma.application.create({
        data: {
          eventId: pastEvent.id,
          userId: user.id,
          email,
          category: "PROGRAMMER",
          status: "REJECTED",
          fullName: a.name,
          studentNumber,
          phone: `0555000000${a.n}`,
          facultyId: department.facultyId,
          departmentId: department.id,
          grade: 3,
          gpa: 2.7,
          transcriptFileId: pastFile.id,
        },
      });
    }
  }
}

// ── Eğitim oturumları ve yoklama (Gece Vardiyası Jam 2026) ───────────

async function seedTrainings(users: Record<DemoKey, string>) {
  const event = await prisma.event.findUniqueOrThrow({ where: { slug: "gece-vardiyasi-2026" } });
  if ((await prisma.trainingSession.count({ where: { eventId: event.id } })) > 0) return;

  const hour = 60 * 60 * 1000;
  const at = (dayOffset: number, h: number) => {
    const d = days(dayOffset);
    d.setUTCHours(h - 3, 0, 0, 0); // Türkiye saati
    return d;
  };
  const now = Date.now();
  const sessions = [
    { title: "Godot ile ilk sahnen", start: at(-25, 10), hours: 3, status: "PRESENT" as const },
    { title: "Piksel piksel: 2D karakter çizimi", start: at(-18, 10), hours: 3, status: "LATE" as const },
    { title: "Oyuncuyu merakta bırakmak: seviye tasarımı", start: at(-11, 10), hours: 3, status: "ABSENT" as const },
    // QR yoklamayı denemek için şu an süren oturum
    { title: "Gece atölyesi: oyunu yayına hazırlama", start: new Date(now - 30 * 60 * 1000), hours: 2, status: null },
  ];

  for (const s of sessions) {
    const endsAt = new Date(s.start.getTime() + s.hours * hour);
    const session = await prisma.trainingSession.create({
      data: {
        eventId: event.id,
        title: s.title,
        description: "Dinlemekten çok yaptığımız bir oturum. Bilgisayarınızı ve şarj aletinizi unutmayın.",
        location: "Mühendislik Fakültesi, Lab 3",
        startsAt: s.start,
        endsAt,
        plannedMinutes: s.hours * 60,
        staff: {
          create: [
            { userId: users.instructor, role: "INSTRUCTOR" },
            { userId: users.assistant, role: "ASSISTANT" },
          ],
        },
      },
    });
    if (s.status) {
      const record = await prisma.attendanceRecord.create({
        data: { sessionId: session.id, userId: users.participant, status: s.status, method: "MANUAL", recordedById: users.instructor },
      });
      await prisma.attendanceChangeLog.create({
        data: { recordId: record.id, newStatus: s.status, method: "MANUAL", changedById: users.instructor },
      });
    }
  }

  const first = await prisma.trainingSession.findFirstOrThrow({ where: { eventId: event.id }, orderBy: { startsAt: "asc" } });
  await prisma.trainingMaterial.create({
    data: { sessionId: first.id, title: "Godot belgeleri", url: "https://docs.godotengine.org", uploadedById: users.instructor },
  });
  await prisma.trainingQuestion.create({
    data: {
      sessionId: first.id,
      askedById: users.participant,
      body: "Sahne ağacında düğümleri nasıl yeniden kullanırız?",
      answer: "Düğümü ayrı bir sahne olarak kaydedip örnekleyebilirsiniz (instance).",
      answeredById: users.instructor,
      answeredAt: new Date(),
    },
  });
}

async function seedPayoutsAndCreative(users: Record<DemoKey, string>) {
  // Tüm etkinliklere varsayılan yaratıcı girdi türleri: iki kavram, iki renk, bir cümle.
  for (const event of await prisma.event.findMany({ select: { id: true } })) {
    if ((await prisma.creativeInputType.count({ where: { eventId: event.id } })) > 0) continue;
    await prisma.creativeInputType.createMany({
      data: [
        { eventId: event.id, kind: "CONCEPT", label: "Kavram", count: 2, order: 0 },
        { eventId: event.id, kind: "COLOR", label: "Renk", count: 2, order: 1 },
        { eventId: event.id, kind: "SENTENCE", label: "Cümle", count: 1, order: 2 },
      ],
    });
  }

  const event = await prisma.event.findUniqueOrThrow({ where: { slug: "gece-vardiyasi-2026" } });
  if ((await prisma.rateCard.count({ where: { eventId: event.id } })) > 0) return;

  await prisma.rateCard.createMany({
    data: [
      { eventId: event.id, role: "INSTRUCTOR", hourlyRate: 750, note: "Genel eğitmen tarifesi" },
      { eventId: event.id, role: "ASSISTANT", hourlyRate: 400, note: "Genel yardımcı eğitmen tarifesi" },
    ],
  });

  // İlk iki biten oturum: biri ödendi, biri onaylı. Üçüncüsü onay bekliyor.
  const past = await prisma.trainingSession.findMany({
    where: { eventId: event.id, endsAt: { lt: new Date() } },
    include: { staff: true },
    orderBy: { startsAt: "asc" },
  });
  const rates = { INSTRUCTOR: 750, ASSISTANT: 400 } as const;
  for (const [index, session] of past.entries()) {
    const minutes = index === 1 ? session.plannedMinutes - 30 : session.plannedMinutes;
    await prisma.trainingSession.update({ where: { id: session.id }, data: { actualMinutes: minutes } });
    for (const staff of session.staff) {
      const approved = index < 2;
      const rate = rates[staff.role];
      await prisma.payout.create({
        data: {
          eventId: event.id,
          sessionId: session.id,
          userId: staff.userId,
          role: staff.role,
          minutes,
          status: index === 0 ? "PAID" : approved ? "APPROVED" : "PENDING",
          hourlyRate: approved ? rate : null,
          amount: approved ? Math.round((minutes / 60) * rate * 100) / 100 : null,
          approvedAt: approved ? new Date() : null,
          approvedById: approved ? users.organizer : null,
          paidAt: index === 0 ? new Date() : null,
          paymentNote: index === 0 ? "Havale, dekont 2026-001" : "",
        },
      });
    }
  }

  // Katılımcının örnek girdileri (yalnızca kendisi görür).
  const types = await prisma.creativeInputType.findMany({ where: { eventId: event.id } });
  const byKind = (kind: "CONCEPT" | "COLOR" | "SENTENCE") => types.find((t) => t.kind === kind)!.id;
  await prisma.creativeInput.createMany({
    data: [
      { eventId: event.id, userId: users.participant, typeId: byKind("CONCEPT"), position: 1, value: "uykusuz müze" },
      { eventId: event.id, userId: users.participant, typeId: byKind("COLOR"), position: 1, value: "#38BDF8" },
      { eventId: event.id, userId: users.participant, typeId: byKind("SENTENCE"), position: 1, value: "Işıklar söndüğünde gölgeler konuşmaya başlar." },
    ],
  });
}

// ── Takımlar ve Game Jam (Gece Vardiyası Jam 2026) ───────────────────

const jamPeople = [
  { n: 1, name: "Yağız Toprak", category: "PROGRAMMER" },
  { n: 2, name: "Naz Erdem", category: "PROGRAMMER" },
  { n: 3, name: "Umut Karaca", category: "PROGRAMMER" },
  { n: 4, name: "Sude Yener", category: "PROGRAMMER" },
  { n: 5, name: "Bora Güneş", category: "PROGRAMMER" },
  { n: 6, name: "Ilgın Soylu", category: "PROGRAMMER" },
  // Devamı eşiğin altında: takımlara dağıtılmaz.
  { n: 7, name: "Emir Kılıç", category: "PROGRAMMER", lowAttendance: true },
  { n: 8, name: "Melis Aydemir", category: "DESIGNER" },
  { n: 9, name: "Derin Tan", category: "DESIGNER" },
  { n: 10, name: "Alp Sezer", category: "DESIGNER" },
  { n: 11, name: "Nehir Duman", category: "DESIGNER", lowAttendance: true },
] as const;

async function seedTeamsAndJam(users: Record<DemoKey, string>) {
  const event = await prisma.event.findUniqueOrThrow({ where: { slug: "gece-vardiyasi-2026" } });
  if ((await prisma.team.count({ where: { eventId: event.id } })) > 0) return;

  const settings = { teamCount: 3, programmersPerTeam: 2, designersPerTeam: 1, maxTeamSize: 4 };
  // Demo katılımcının devamı %67; eşik %60 olduğu için "eşiğe yakın" görünür ama takıma girer.
  await prisma.eventSettings.update({ where: { eventId: event.id }, data: { ...settings, attendanceThreshold: 0.6 } });

  const passwordHash = await hashPassword(process.env.DEMO_PASSWORD ?? "GameJam-Demo-2027");
  const departments = await prisma.department.findMany({ orderBy: { name: "asc" } });
  const sessions = await prisma.trainingSession.findMany({
    where: { eventId: event.id, endsAt: { lt: new Date() } },
    orderBy: { startsAt: "asc" },
  });

  const people: { userId: string; name: string; category: "PROGRAMMER" | "DESIGNER"; low: boolean; n: number; email: string }[] = [
    { userId: users.participant, email: "katilimci@ogr.gamejam.local", name: "Kaan Ersoy", category: "PROGRAMMER", low: false, n: 0 },
  ];
  for (const p of jamPeople) {
    const email = `jam${p.n}@ogr.gamejam.local`;
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name: p.name, passwordHash, emailVerifiedAt: new Date(), studentNumber: `20260020${String(p.n).padStart(2, "0")}` },
    });
    await prisma.eventRoleAssignment.upsert({
      where: { eventId_userId_role: { eventId: event.id, userId: user.id, role: "PARTICIPANT" } },
      update: {},
      create: { eventId: event.id, userId: user.id, role: "PARTICIPANT" },
    });
    people.push({ userId: user.id, email, name: p.name, category: p.category, low: "lowAttendance" in p, n: p.n });
    for (const [i, session] of sessions.entries()) {
      const status = "lowAttendance" in p && i > 0 ? "ABSENT" : "PRESENT";
      await prisma.attendanceRecord.create({
        data: { sessionId: session.id, userId: user.id, status, method: "MANUAL", recordedById: users.instructor },
      });
    }
  }

  // Katılım onayı (CONFIRMED başvuru): takım dağıtımında kategori buradan okunur.
  for (const p of people) {
    const department = departments[p.n % departments.length];
    const key = `transcript/demo/jam-${p.n}-${Date.now()}.pdf`;
    try {
      await putObject("PRIVATE", key, DEMO_PDF, "application/pdf");
    } catch {
      // Depolama yoksa da kayıt oluşur; yalnızca transkript indirilemez.
    }
    const file = await prisma.fileObject.create({
      data: {
        bucket: "PRIVATE",
        storageKey: key,
        originalName: "ornek-transkript.pdf",
        mimeType: "application/pdf",
        sizeBytes: DEMO_PDF.length,
        sha256: createHash("sha256").update(DEMO_PDF).digest("hex"),
        uploadedById: p.userId,
        eventId: event.id,
      },
    });
    await prisma.application.create({
      data: {
        eventId: event.id,
        userId: p.userId,
        email: p.email,
        category: p.category,
        status: "CONFIRMED",
        fullName: p.name,
        studentNumber: `20260030${String(p.n).padStart(2, "0")}`,
        phone: `05550001${String(p.n).padStart(3, "0")}`,
        facultyId: department.facultyId,
        departmentId: department.id,
        grade: 2 + (p.n % 3),
        gpa: 3.1,
        motivation: "Bir oyunu baştan sona bitirmenin nasıl bir şey olduğunu görmek istiyorum.",
        transcriptFileId: file.id,
        decidedAt: days(-35),
        decidedById: users.organizer,
      },
    });
  }

  const candidates: Candidate[] = people.filter((p) => !p.low).map((p) => ({ userId: p.userId, name: p.name, category: p.category }));
  const result = generateTeams(candidates, settings, seededRng(2026));
  if (!result.ok) throw new Error(result.error);
  const run = await prisma.teamGenerationRun.create({
    data: { eventId: event.id, status: "APPLIED", settings, result: JSON.parse(JSON.stringify(result.teams)), createdById: users.organizer, appliedAt: new Date() },
  });
  const names = ["Gece Kuşları", "Sıcak Çikolata", "Üçüncü Vardiya"];
  let demoTeamId = "";
  for (const [i, t] of result.teams.entries()) {
    const hasDemo = t.members.some((m) => m.userId === users.participant);
    const team = await prisma.team.create({
      data: {
        eventId: event.id,
        name: names[i] ?? t.name,
        runId: run.id,
        githubUrl: hasDemo ? "https://github.com/ornek-takim/uykusuz-golge" : null,
        members: { create: t.members.map((m) => ({ eventId: event.id, userId: m.userId, category: m.category })) },
      },
    });
    if (hasDemo) demoTeamId = team.id;
  }

  const demoTeam = await prisma.team.findUniqueOrThrow({ where: { id: demoTeamId }, include: { members: true } });
  const mate = demoTeam.members.find((m) => m.userId !== users.participant)?.userId ?? users.participant;
  await prisma.teamTask.createMany({
    data: [
      { teamId: demoTeam.id, title: "Oyun fikrini netleştir", status: "DONE", assigneeId: users.participant, createdById: users.participant },
      { teamId: demoTeam.id, title: "Bekçinin yürüyüşü ve gölge gecikmesi", status: "DOING", assigneeId: users.participant, createdById: users.participant },
      { teamId: demoTeam.id, title: "Bekçi ve müze çizimleri", status: "DOING", assigneeId: mate, createdById: users.participant },
      { teamId: demoTeam.id, title: "Ses efektleri", status: "TODO", createdById: users.participant },
    ],
  });
  await prisma.devlog.create({
    data: {
      teamId: demoTeam.id,
      authorId: users.participant,
      title: "İlk gece: bekçi ve gölgesi",
      body: "Temadan yola çıkıp boş bir müzede nöbet tutan bekçiyi seçtik. Gölgesi iki saniye geriden geliyor ve bazı kapıları yalnızca o açabiliyor.",
    },
  });
  await prisma.supportTicket.create({
    data: {
      eventId: event.id,
      teamId: demoTeam.id,
      openedById: users.participant,
      title: "Çarpışma algılama çalışmıyor",
      body: "Karakter platformların içinden geçiyor. CollisionShape2D ayarlarında neyi kaçırıyor olabiliriz?",
    },
  });
  await prisma.supportTicket.create({
    data: {
      eventId: event.id,
      teamId: demoTeam.id,
      openedById: mate,
      title: "Sprite sayfası nasıl dışa aktarılır?",
      body: "Aseprite'tan Godot'ya sprite sayfasını hangi ayarlarla aktarmalıyız?",
      status: "CLAIMED",
      claimedById: users.assistant,
      claimedAt: new Date(),
    },
  });

  // Yarışma başladığında açıklanmış tema. Bildirim zaten gönderilmiş sayılır.
  await prisma.jamTheme.create({
    data: {
      eventId: event.id,
      title: "Saat 03.00",
      description: "Herkes uyurken olup biten bir şey oyununuzun merkezinde olsun.",
      revealAt: days(-1),
      notifiedAt: new Date(),
      updatedById: users.organizer,
    },
  });
  // Henüz açıklanmamış tema: organizatör dışında kimse göremez (kabul testi 11).
  const upcoming = await prisma.event.findUniqueOrThrow({ where: { slug: "piksel-kampi-2027" } });
  await prisma.jamTheme.upsert({
    where: { eventId: upcoming.id },
    update: {},
    create: { eventId: upcoming.id, title: "Yarım kalan", description: "Gizli tema örneği.", revealAt: days(52), updatedById: users.organizer },
  });
}

// ── Oyun teslimleri (Gece Vardiyası Jam 2026) ────────────────────────

async function seedGames(users: Record<DemoKey, string>) {
  const event = await prisma.event.findUniqueOrThrow({ where: { slug: "gece-vardiyasi-2026" } });
  if ((await prisma.game.count({ where: { eventId: event.id } })) > 0) return;
  const teams = await prisma.team.findMany({ where: { eventId: event.id }, include: { members: true }, orderBy: { createdAt: "asc" } });
  const demoTeam = teams.find((t) => t.members.some((m) => m.userId === users.participant));
  const others = teams.filter((t) => t.id !== demoTeam?.id);
  if (!demoTeam || others.length === 0) return;

  // Demo takım: taslak oyun, iki HTML5 sürümü (teslim süresi açık; yeni sürüm yüklenebilir).
  const game = await prisma.game.create({
    data: {
      eventId: event.id,
      teamId: demoTeam.id,
      slug: "uykusuz-golge",
      title: "Uykusuz Gölge",
      description: "Gece bekçisiyle gölgesinin iki saniye arayla dolaştığı, kapıları birlikte açtıkları bir müze bulmacası.",
      genre: "Bulmaca",
      engine: "Saf JavaScript (canvas)",
      technologies: "HTML5, Canvas API",
      howToPlay: "Ok tuşlarıyla yürü. Gölgen iki saniye önce durduğun yerden geçer.",
      githubUrl: demoTeam.githubUrl,
      credits: {
        create: demoTeam.members.map((m) => ({ userId: m.userId, role: m.userId === users.participant ? "Oynanış programlama" : m.category === "DESIGNER" ? "Görsel tasarım" : "Seviye tasarımı" })),
      },
    },
  });
  try {
    for (const [i, note] of ["İlk oynanabilir sürüm", "Gölge efekti eklendi"].entries()) {
      const js = i === 0 ? SHADOW_GAME_JS.replace("trail.forEach", "[].forEach") : SHADOW_GAME_JS;
      const zip = zipSync({ "index.html": strToU8(gameHtml(game.title)), "game.js": strToU8(js) });
      const extracted = await extractHtml5Game(zip);
      await prisma.gameVersion.create({
        data: { gameId: game.id, number: i + 1, kind: "HTML5", note, createdById: users.participant, ...extracted },
      });
    }
  } catch (err) {
    console.warn("Örnek HTML5 oyun yüklenemedi (depolama çalışıyor mu?):", (err as Error).message);
  }

  // İkinci takım: HTML5 teslim, kesinleşti ve yayında (ziyaretçi tarayıcıda oynayabilir).
  const published = await prisma.game.create({
    data: {
      eventId: event.id,
      teamId: others[0].id,
      slug: "ates-bocegi-nobeti",
      title: "Ateş Böceği Nöbeti",
      description: "Gece yarısı kavanozdan kaçan ateş böceklerini gün doğmadan topladığın, otuz saniyelik bir nöbet.",
      genre: "Refleks",
      engine: "Saf JavaScript (canvas)",
      technologies: "HTML5, Canvas API",
      howToPlay: "Işığı gördüğün yere tıkla. Yakaladıkça böcekler hızlanır; telefonda dokunarak da oynanır.",
    },
  });
  const versionBase = { gameId: published.id, number: 1, note: "Jam sürümü", createdById: others[0].members[0].userId };
  let final: { id: string };
  try {
    const extracted = await extractHtml5Game(zipSync({ "index.html": strToU8(gameHtml(published.title)), "game.js": strToU8(FIREFLY_GAME_JS) }));
    final = await prisma.gameVersion.create({ data: { ...versionBase, kind: "HTML5", ...extracted } });
  } catch (err) {
    console.warn("Yayındaki HTML5 oyun yüklenemedi, bağlantı türüyle eklendi:", (err as Error).message);
    final = await prisma.gameVersion.create({ data: { ...versionBase, kind: "LINK", linkUrl: "https://example.com/ates-bocegi-nobeti" } });
  }
  await prisma.game.update({
    where: { id: published.id },
    data: { status: "PUBLISHED", finalVersionId: final.id, finalizedAt: new Date(), finalizedById: others[0].members[0].userId, publishedAt: new Date(), publishedById: users.organizer },
  });
  // Üçüncü takım henüz teslim etmedi (organizatör panelinde "teslim yok" görünür).
}

// ── Jüri, ödüller ve halk oyları (Gece Vardiyası Jam 2026) ───────────

async function seedJury(users: Record<DemoKey, string>) {
  const event = await prisma.event.findUniqueOrThrow({ where: { slug: "gece-vardiyasi-2026" } });
  if ((await prisma.juryCriterion.count({ where: { eventId: event.id } })) > 0) return;

  const criteria = [
    { name: "Eğlence", description: "Oynaması keyifli mi?", weight: 30 },
    { name: "Tema uyumu", description: "Jam temasını ne kadar iyi yorumluyor?", weight: 25 },
    { name: "Görsel ve ses", description: "Sanat yönetimi, ses ve müzik", weight: 20 },
    { name: "Teknik", description: "Kararlılık, kontroller, performans", weight: 15 },
    { name: "Özgünlük", description: "Fikir ne kadar yeni?", weight: 10 },
  ];
  const created: { id: string }[] = [];
  for (const [order, c] of criteria.entries()) {
    created.push(await prisma.juryCriterion.create({ data: { eventId: event.id, order, minScore: 1, maxScore: 10, ...c } }));
  }
  await prisma.eventSettings.update({ where: { eventId: event.id }, data: { tieBreakCriterionId: created[0].id } });

  const games = await prisma.game.findMany({ where: { eventId: event.id }, include: { team: { include: { members: true } } } });
  for (const g of games) {
    await prisma.juryAssignment.create({ data: { eventId: event.id, gameId: g.id, juryUserId: users.jury } });
  }

  // Kesinleşmiş oyun için onaylanmış değerlendirme. Önce puanlar (taslakken), sonra onay.
  const finalized = games.find((g) => g.status !== "DRAFT");
  if (finalized) {
    const evaluation = await prisma.juryEvaluation.create({
      data: { eventId: event.id, gameId: finalized.id, juryUserId: users.jury, comment: "Karanlık ve ışık çok iyi kullanılmış, tema hemen anlaşılıyor. Kavanoz doldukça çalan bir ses eklenirse nöbet daha da canlanır." },
    });
    const scores = [8, 7, 6, 8, 9];
    await prisma.juryScore.createMany({ data: created.map((c, i) => ({ evaluationId: evaluation.id, criterionId: c.id, score: scores[i] })) });
    await prisma.juryEvaluation.update({ where: { id: evaluation.id }, data: { status: "SUBMITTED", submittedAt: new Date() } });

    // Halk oyları: takımı dışındaki iki katılımcı.
    const voters = await prisma.teamMember.findMany({ where: { eventId: event.id, teamId: { not: finalized.teamId } }, take: 2 });
    for (const v of voters) {
      await prisma.publicVote.create({ data: { eventId: event.id, gameId: finalized.id, userId: v.userId } });
    }
  }

  await prisma.awardCategory.createMany({
    data: [
      { eventId: event.id, name: "Jüri birincisi", kind: "JURY_RANK", rank: 1, order: 0 },
      { eventId: event.id, name: "Jüri ikincisi", kind: "JURY_RANK", rank: 2, order: 1 },
      { eventId: event.id, name: "Halkın favorisi", kind: "PUBLIC_VOTE", order: 2 },
      { eventId: event.id, name: "En iyi görsel tasarım", kind: "MANUAL", gameId: finalized?.id ?? null, order: 3 },
    ],
  });
}

// ── Duyurular, bildirimler, arşiv ve belgeler ──────────────────

async function seedNoticesArchiveCertificates(users: Record<DemoKey, string>) {
  const jam = await prisma.event.findUniqueOrThrow({ where: { slug: "gece-vardiyasi-2026" } });
  if ((await prisma.announcement.count({ where: { eventId: jam.id } })) > 0) return;

  // Yayınlanmış duyuru ve bildirimleri; bir de ileri tarihe planlanmış duyuru.
  const members = await prisma.eventRoleAssignment.findMany({ where: { eventId: jam.id }, select: { userId: true } });
  await prisma.announcement.create({
    data: {
      eventId: jam.id,
      title: "Vardiya başladı!",
      body: "Tema çalışma alanınızda. Görevleri panoya dağıtın, her gecenin sonunda devlog'a birkaç satır bırakın.",
      audience: [],
      publishAt: days(-1),
      publishedAt: days(-1),
      recipientCount: new Set(members.map((m) => m.userId)).size,
      createdById: users.organizer,
    },
  });
  await prisma.notification.createMany({
    data: [...new Set(members.map((m) => m.userId))].map((userId) => ({
      userId,
      eventId: jam.id,
      title: "Vardiya başladı!",
      body: "Tema çalışma alanınızda. Görevleri panoya dağıtın, her gecenin sonunda devlog'a birkaç satır bırakın.",
      link: "/etkinlik/gece-vardiyasi-2026/jam",
      createdAt: days(-1),
    })),
  });
  await prisma.announcement.create({
    data: {
      eventId: jam.id,
      title: "Üç dakikada oyununu anlat",
      body: "Teslimden sonra her takım oyununu jüriye üç dakikada gösterecek. Sunum sırası çalışma alanında duyurulur.",
      audience: ["PARTICIPANT", "JURY"],
      sendEmail: true,
      publishAt: days(1),
      createdById: users.organizer,
    },
  });

  // Arşivlenmiş etkinlik (İlk Kıvılcım Jam 2025): tema, eğitim, takımlar, yayınlanmış oyun, ödül.
  const past = await prisma.event.findUniqueOrThrow({ where: { slug: "ilk-kivilcim-2025" } });
  if ((await prisma.team.count({ where: { eventId: past.id } })) === 0) {
    const competition = await prisma.eventPhase.findUniqueOrThrow({ where: { eventId_type: { eventId: past.id, type: "COMPETITION" } } });
    await prisma.jamTheme.create({
      data: { eventId: past.id, title: "Tek ışık", description: "Ekranda yalnızca bir ışık kaynağı olabilir; oyun onun etrafında dönmeli.", revealAt: competition.startsAt, notifiedAt: competition.startsAt, updatedById: users.organizer },
    });
    await prisma.trainingSession.create({
      data: {
        eventId: past.id,
        title: "Kâğıttan ekrana: bir günde prototip",
        startsAt: days(-365),
        endsAt: new Date(days(-365).getTime() + 3 * 60 * 60 * 1000),
        plannedMinutes: 180,
        staff: { create: [{ userId: users.instructor, role: "INSTRUCTOR" }] },
      },
    });
    const pastPeople = await prisma.user.findMany({ where: { email: { in: ["jam1@ogr.gamejam.local", "jam8@ogr.gamejam.local", "jam2@ogr.gamejam.local"] } }, orderBy: { email: "asc" }, select: { id: true } });
    for (const u of pastPeople) {
      await prisma.eventRoleAssignment.upsert({
        where: { eventId_userId_role: { eventId: past.id, userId: u.id, role: "PARTICIPANT" } },
        update: {},
        create: { eventId: past.id, userId: u.id, role: "PARTICIPANT" },
      });
    }
    const teamA = await prisma.team.create({
      data: {
        eventId: past.id,
        name: "Kıyı Ekibi",
        members: {
          create: [
            { eventId: past.id, userId: users.participant, category: "PROGRAMMER" },
            ...(pastPeople[0] ? [{ eventId: past.id, userId: pastPeople[0].id, category: "DESIGNER" as const }] : []),
          ],
        },
      },
    });
    if (pastPeople[1]) {
      await prisma.team.create({
        data: { eventId: past.id, name: "Kum Saati", members: { create: [{ eventId: past.id, userId: pastPeople[1].id, category: "PROGRAMMER" }] } },
      });
    }
    const game = await prisma.game.create({
      data: {
        eventId: past.id,
        teamId: teamA.id,
        slug: "fener-bekcisi",
        title: "Fener Bekçisi",
        description: "Denizi tarayan ışık tam geminin üstündeyken boşluğa basıp kayalara çarpmasını önlediğin bir zamanlama oyunu.",
        genre: "Zamanlama",
        engine: "Saf JavaScript (canvas)",
        technologies: "HTML5, Canvas API",
        howToPlay: "Işık geminin üstüne geldiğinde boşluk tuşuna bas ya da ekrana dokun. Üç gemi kayalara çarparsa fener söner.",
      },
    });
    const pastVersion = { gameId: game.id, number: 1, note: "Jam sürümü", createdById: users.participant, createdAt: competition.endsAt };
    let version: { id: string };
    try {
      const extracted = await extractHtml5Game(zipSync({ "index.html": strToU8(gameHtml(game.title)), "game.js": strToU8(LIGHTHOUSE_GAME_JS) }));
      version = await prisma.gameVersion.create({ data: { ...pastVersion, kind: "HTML5", ...extracted } });
    } catch (err) {
      console.warn("Arşivdeki HTML5 oyun yüklenemedi, bağlantı türüyle eklendi:", (err as Error).message);
      version = await prisma.gameVersion.create({ data: { ...pastVersion, kind: "LINK", linkUrl: "https://example.com/fener-bekcisi" } });
    }
    await prisma.game.update({
      where: { id: game.id },
      data: { status: "PUBLISHED", finalVersionId: version.id, finalizedAt: competition.endsAt, publishedAt: competition.endsAt, publishedById: users.organizer },
    });
    await prisma.awardCategory.create({ data: { eventId: past.id, name: "Jüri özel ödülü", kind: "MANUAL", gameId: game.id } });

    // Belgeler: biri üretim kuyruğunda (npm run jobs:run ya da "Belgeler" sekmesi PDF'ini üretir),
    // biri iptal edilmiş (doğrulama sayfasında "geçersiz" görünür — kabul testi 22).
    await prisma.certificate.create({
      data: { number: "GJ-2025-DEMO-GCRL", key: `${past.id}:${users.participant}:PARTICIPANT:`, eventId: past.id, userId: users.participant, type: "PARTICIPANT" },
    });
    await prisma.certificate.create({
      data: { number: "GJ-2025-DEMO-AWRD", key: `${past.id}:${users.participant}:AWARD:Jüri özel ödülü`, eventId: past.id, userId: users.participant, type: "AWARD", detail: "Jüri özel ödülü" },
    });
    if (pastPeople[1]) {
      await prisma.certificate.create({
        data: {
          number: "GJ-2025-TEST-IPTL",
          key: `${past.id}:${pastPeople[1].id}:PARTICIPANT:`,
          eventId: past.id,
          userId: pastPeople[1].id,
          type: "PARTICIPANT",
          status: "REVOKED",
          revokedAt: days(-200),
          revokedById: users.organizer,
          revokeReason: "Devam koşulu yanlış hesaplanmıştı; belge yanlışlıkla düzenlendi.",
        },
      });
    }
  }
}

async function seedArchive(users: Record<DemoKey, string>) {
  const past = await prisma.event.findUniqueOrThrow({ where: { slug: "ilk-kivilcim-2025" } });
  try {
    await seedArchiveApplications(prisma, past.id, users.organizer, DEMO_PDF);
    await seedArchivePhotos(prisma, past.id, users.organizer);
  } catch (err) {
    console.warn("Arşivin örnek başvuru ve fotoğrafları eklenemedi (depolama ya da sharp):", (err as Error).message);
  }
}

// ── Galeri (örnek fotoğraflar sharp ile üretilir) ──────────────

async function seedGallery(users: Record<DemoKey, string>) {
  const jam = await prisma.event.findUniqueOrThrow({ where: { slug: "gece-vardiyasi-2026" } });
  if ((await prisma.mediaPost.count({ where: { eventId: jam.id } })) > 0) return;
  // Depolama çalışmıyorsa fotoğraflar eklenemez ama albüm kalır; tekrar çalıştırmada yeniden oluşturulmaz.
  const album = await prisma.mediaAlbum.upsert({
    where: { eventId_name: { eventId: jam.id, name: "İlk vardiya" } },
    update: {},
    create: { eventId: jam.id, name: "İlk vardiya" },
  });

  const items = [
    { eventId: jam.id, title: "Stüdyonun kapıları açıldı", color: "#0F766E", visibility: "PUBLIC" as const, author: users.organizer },
    { eventId: jam.id, title: "Ekranlar hâlâ açık", color: "#7C3AED", visibility: "PUBLIC" as const, author: users.participant },
    { eventId: jam.id, title: "Kahve molası", color: "#1E293B", visibility: "EVENT" as const, author: users.participant },
  ];
  const created: { id: string }[] = [];
  try {
    for (const item of items) {
      const bytes = await demoPhoto(item.title, item.color);
      const key = `image/demo/${createHash("sha256").update(item.title).digest("hex").slice(0, 16)}-${Date.now()}.jpg`;
      await putObject("PRIVATE", key, bytes, "image/jpeg");
      const file = await prisma.fileObject.create({
        data: { bucket: "PRIVATE", storageKey: key, originalName: "foto.jpg", mimeType: "image/jpeg", sizeBytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex"), uploadedById: item.author, eventId: item.eventId },
      });
      created.push(
        await prisma.mediaPost.create({
          data: { eventId: item.eventId, authorId: item.author, kind: "IMAGE", fileId: file.id, caption: item.title, visibility: item.visibility, albumId: album.id },
        }),
      );
    }
  } catch (err) {
    console.warn("Örnek galeri fotoğrafları eklenemedi (depolama ya da sharp):", (err as Error).message);
    return;
  }

  const [opening, teams] = created;
  await prisma.mediaLike.createMany({ data: [{ postId: opening.id, userId: users.participant }, { postId: teams.id, userId: users.organizer }] });
  await prisma.mediaComment.create({ data: { postId: teams.id, authorId: users.instructor, body: "Saat üç buçuk ve kimse uyumuyor, tebrikler!" } });
  await prisma.mediaTag.create({ data: { postId: teams.id, userId: users.participant, createdById: users.participant } });
  // Moderasyon kuyruğunda bekleyen bir bildirim.
  await prisma.mediaReport.create({ data: { postId: teams.id, reporterId: users.assistant, reason: "Arka planda bir katılımcının ekranındaki kişisel bilgi okunuyor." } });
}

/**
 * Faz 7-C: sponsorluk tutarları, bütçe kalemleri, envanter ve tahsisler, ikram planı,
 * organizatör görevleri. Yıllar arası karşılaştırma için geçmiş etkinliğe de birkaç kalem eklenir.
 * Tekrar çalıştırıldığında kayıtları çoğaltmaz.
 */
async function seedBudget(users: Record<DemoKey, string>) {
  const jam = await prisma.event.findUniqueOrThrow({ where: { slug: "gece-vardiyasi-2026" } });
  const past = await prisma.event.findUniqueOrThrow({ where: { slug: "ilk-kivilcim-2025" } });
  const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

  // Sponsorlar: ilki nakdi, ikincisi ayni katkı.
  const sponsors = await prisma.eventSponsor.findMany({ where: { eventId: jam.id }, orderBy: { order: "asc" } });
  if (sponsors[0] && sponsors[0].amount === null) {
    await prisma.eventSponsor.update({ where: { id: sponsors[0].id }, data: { contribution: "CASH", amount: 25000 } });
  }
  if (sponsors[1] && sponsors[1].amount === null) {
    await prisma.eventSponsor.update({
      where: { id: sponsors[1].id },
      data: { contribution: "IN_KIND", amount: 12000, inKindNote: "Jam boyunca 10 adet grafik tablet ödünç" },
    });
  }

  if ((await prisma.budgetItem.count({ where: { eventId: jam.id } })) === 0) {
    await prisma.budgetItem.createMany({
      data: [
        { eventId: jam.id, kind: "INCOME", category: "Fakülte desteği", description: "Mühendislik Fakültesi etkinlik desteği", amount: 15000, occurredOn: day("2026-09-01"), createdById: users.organizer },
        { eventId: jam.id, kind: "EXPENSE", category: "Ödül", description: "Birincilik, ikincilik ve üçüncülük ödülleri", amount: 18000, occurredOn: day("2026-11-20"), createdById: users.organizer },
        { eventId: jam.id, kind: "EXPENSE", category: "Basılı materyal", description: "Afiş, yaka kartı ve sertifika baskısı", amount: 2750.5, occurredOn: day("2026-10-02"), createdById: users.organizer },
        { eventId: jam.id, kind: "EXPENSE", category: "Tanıtım", description: "Sosyal medya tanıtımı", amount: 1500, occurredOn: day("2026-09-15"), createdById: users.organizer },
      ],
    });
  }
  if ((await prisma.budgetItem.count({ where: { eventId: past.id } })) === 0) {
    await prisma.budgetItem.createMany({
      data: [
        { eventId: past.id, kind: "EXPENSE", category: "Ödül", description: "2025 jam ödülleri", amount: 12000, occurredOn: day("2025-11-22"), createdById: users.organizer },
        { eventId: past.id, kind: "EXPENSE", category: "Basılı materyal", description: "Afiş ve sertifika baskısı", amount: 1900, occurredOn: day("2025-10-05"), createdById: users.organizer },
      ],
    });
  }

  if ((await prisma.equipmentItem.count({ where: { eventId: jam.id } })) === 0) {
    const tablets = await prisma.equipmentItem.create({
      data: { eventId: jam.id, name: "Grafik tablet", category: "Donanım", quantity: 10, note: "Sponsordan ödünç" },
    });
    const headsets = await prisma.equipmentItem.create({
      data: { eventId: jam.id, name: "Kulaklık", category: "Donanım", quantity: 12, unitCost: 450 },
    });
    await prisma.equipmentItem.create({
      data: { eventId: jam.id, name: "Uzatma kablosu", category: "Altyapı", quantity: 15, unitCost: 120 },
    });
    const teams = await prisma.team.findMany({ where: { eventId: jam.id }, orderBy: { name: "asc" }, take: 2 });
    if (teams[0]) {
      await prisma.equipmentAssignment.create({ data: { itemId: tablets.id, teamId: teams[0].id, quantity: 2, assignedById: users.organizer } });
      await prisma.equipmentAssignment.create({ data: { itemId: headsets.id, teamId: teams[0].id, quantity: 4, assignedById: users.organizer } });
    }
    if (teams[1]) {
      await prisma.equipmentAssignment.create({
        data: { itemId: tablets.id, teamId: teams[1].id, quantity: 1, assignedById: users.organizer, returnedAt: new Date(), note: "Sorunsuz iade" },
      });
    }
  }

  if ((await prisma.cateringMeal.count({ where: { eventId: jam.id } })) === 0) {
    await prisma.cateringMeal.createMany({
      data: [
        { eventId: jam.id, day: day("2026-11-14"), meal: "LUNCH", headcount: 40, unitCost: 140, supplier: "Kampüs yemekhanesi" },
        { eventId: jam.id, day: day("2026-11-14"), meal: "DINNER", headcount: 40, unitCost: 160, supplier: "Kampüs yemekhanesi", note: "4 vejetaryen" },
        { eventId: jam.id, day: day("2026-11-15"), meal: "BREAKFAST", headcount: 36, unitCost: 85 },
        { eventId: jam.id, day: day("2026-11-15"), meal: "SNACK", headcount: 40, unitCost: 35.5, note: "Gece ikramı: pizza ve içecek" },
      ],
    });
  }
  if ((await prisma.cateringMeal.count({ where: { eventId: past.id } })) === 0) {
    await prisma.cateringMeal.create({ data: { eventId: past.id, day: day("2025-11-15"), meal: "LUNCH", headcount: 30, unitCost: 110 } });
  }

  if ((await prisma.organizerTask.count({ where: { eventId: jam.id } })) === 0) {
    const now = Date.now();
    await prisma.organizerTask.createMany({
      data: [
        { eventId: jam.id, title: "Salon rezervasyonunu onayla", status: "DONE", completedAt: new Date(now - 10 * 864e5), assigneeId: users.organizer, createdById: users.organizer },
        { eventId: jam.id, title: "Jüri yemeğini ayarla", status: "IN_PROGRESS", dueAt: day(new Date(now + 3 * 864e5).toISOString().slice(0, 10)), assigneeId: users.organizer, createdById: users.organizer },
        { eventId: jam.id, title: "Sertifika baskısı için teklif al", status: "TODO", dueAt: day(new Date(now - 2 * 864e5).toISOString().slice(0, 10)), createdById: users.organizer, description: "En az üç matbaadan teklif." },
        { eventId: jam.id, title: "Ödül töreni sunucusunu belirle", status: "TODO", createdById: users.organizer },
      ],
    });
  }
}

/** Çalışma alanları: iki laboratuvar; takımlar dengeli dağıtılır, sonuncusu atanmamış bırakılır (demo için). */
async function seedWorkspaces() {
  const jam = await prisma.event.findUniqueOrThrow({ where: { slug: "gece-vardiyasi-2026" } });
  const labs = [
    { name: "Bilgisayar Lab 1", location: "Mühendislik Fakültesi B blok, zemin kat", capacity: 8, notes: "Projeksiyon ve uzatma kabloları var." },
    { name: "Bilgisayar Lab 2", location: "Mühendislik Fakültesi B blok, 1. kat", capacity: 6, notes: "" },
  ];
  const ids: string[] = [];
  for (const lab of labs) {
    const ws = await prisma.workspace.upsert({
      where: { eventId_name: { eventId: jam.id, name: lab.name } },
      update: {},
      create: { eventId: jam.id, ...lab },
    });
    ids.push(ws.id);
  }
  const teams = await prisma.team.findMany({ where: { eventId: jam.id }, orderBy: { name: "asc" }, select: { id: true } });
  for (const [i, t] of teams.slice(0, -1).entries()) {
    await prisma.team.update({ where: { id: t.id }, data: { workspaceId: ids[i % ids.length] } });
  }
}

async function main() {
  await seedFaculties();
  const users = await seedUsers();
  await seedEvents(users);
  await seedApplications(users);
  await seedTrainings(users);
  await seedPayoutsAndCreative(users);
  await seedTeamsAndJam(users);
  await seedGames(users);
  await seedJury(users);
  await seedNoticesArchiveCertificates(users);
  await seedArchive(users);
  await seedGallery(users);
  await seedBudget(users);
  await seedWorkspaces();

  console.log("Seed tamam:", {
    faculties: await prisma.faculty.count(),
    departments: await prisma.department.count(),
    users: await prisma.user.count(),
    events: await prisma.event.count(),
    roles: await prisma.eventRoleAssignment.count(),
    applications: await prisma.application.count(),
    trainings: await prisma.trainingSession.count(),
    payouts: await prisma.payout.count(),
    teams: await prisma.team.count(),
    games: await prisma.game.count(),
    evaluations: await prisma.juryEvaluation.count(),
    certificates: await prisma.certificate.count(),
    photos: await prisma.mediaPost.count(),
    budgetItems: await prisma.budgetItem.count(),
    equipment: await prisma.equipmentItem.count(),
    meals: await prisma.cateringMeal.count(),
    tasks: await prisma.organizerTask.count(),
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
