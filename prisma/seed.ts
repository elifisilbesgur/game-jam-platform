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
  { key: "organizer", email: "organizator@gamejam.local", name: "Demo Organizatör" },
  { key: "instructor", email: "egitmen@gamejam.local", name: "Demo Eğitmen" },
  { key: "assistant", email: "yardimci@gamejam.local", name: "Demo Yardımcı Eğitmen" },
  { key: "jury", email: "juri@gamejam.local", name: "Demo Jüri" },
  {
    key: "participant",
    email: "katilimci@ogr.gamejam.local",
    name: "Demo Katılımcı",
    studentNumber: "202700001",
  },
  {
    key: "applicant",
    email: "basvuru@ogr.gamejam.local",
    name: "Demo Başvuru Sahibi",
    studentNumber: "202700002",
  },
  // İlk girişte şifresini değiştirmek zorunda olan hesap (zorunlu şifre değişikliğini göstermek için).
  { key: "newcomer", email: "yeni@gamejam.local", name: "Demo Yeni Hesap", mustChangePassword: true },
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
    slug: "kamp-2027-bahar",
    name: "Oyun Geliştirme Kampı 2027 Bahar",
    year: 2027,
    status: "PUBLISHED",
    description: "Programcı ve tasarımcıların birlikte oyun geliştirdiği eğitim kampı ve Game Jam.",
    primaryColor: "#6D28D9",
    secondaryColor: "#F59E0B",
    phases: {
      APPLICATION: [-7, 14],
      TRAINING: [21, 35],
      COMPETITION: [36, 38],
      RESULTS: [40, 40],
    },
    roles: [
      ["organizer", "ORGANIZER"],
      ["applicant", "APPLICANT"],
    ],
  },
  {
    // Yarışma aşamasında olan etkinlik
    slug: "jam-2026-guz",
    name: "Game Jam 2026 Güz",
    year: 2026,
    status: "PUBLISHED",
    description: "Güz dönemi kampı: eğitimler tamamlandı, takımlar yarışıyor.",
    primaryColor: "#0F766E",
    secondaryColor: "#E11D48",
    phases: {
      APPLICATION: [-60, -40],
      TRAINING: [-30, -5],
      COMPETITION: [-1, 2],
      RESULTS: [4, 4],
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
    slug: "jam-2025",
    name: "Game Jam 2025",
    year: 2025,
    status: "ARCHIVED",
    description: "Tamamlanmış etkinlik; arşiv sayfası için örnek.",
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
        contactEmail: "gamejam@gamejam.local",
        rules:
          "Takımlar etkinlik süresince birlikte çalışır.\nOyunlar yarışma aşaması bitmeden teslim edilmelidir.\nHazır oyun şablonu kullanılabilir; kullanılan varlıkların kaynağı belirtilmelidir.",
        archivedAt: e.status === "ARCHIVED" ? days(-330) : null,
      },
    });

    await prisma.eventSettings.upsert({
      where: { eventId: event.id },
      update: {},
      create: {
        eventId: event.id,
        allowedEmailDomain: "ogr.gamejam.local",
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
        homeLayout: ["hero", "countdown", "about", "trainers", "sponsors", "faq"],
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
          { eventId: event.id, name: "Demo Teknoloji A.Ş.", url: "https://example.com", tier: "Ana sponsor", order: 0 },
          { eventId: event.id, name: "Demo Oyun Stüdyosu", tier: "Destekçi", order: 1 },
        ],
      });
    }
    if ((await prisma.eventFaq.count({ where: { eventId: event.id } })) === 0) {
      await prisma.eventFaq.createMany({
        data: [
          {
            eventId: event.id,
            question: "Kimler başvurabilir?",
            answer: "Üniversitemizin öğrenci e-posta adresine sahip tüm öğrenciler başvurabilir.",
            order: 0,
          },
          {
            eventId: event.id,
            question: "Oyun geliştirme deneyimi gerekli mi?",
            answer: "Hayır. Eğitim aşamasında temel konular anlatılır.",
            order: 1,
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
  { n: 1, name: "Deniz Aydın", category: "PROGRAMMER", grade: 2, gpa: 3.4, github: "torvalds", rubric: [4, 4, 4, 5] },
  { n: 2, name: "Ece Kaya", category: "PROGRAMMER", grade: 3, gpa: 3.1, github: null, rubric: [3, 5, 3, 4] },
  { n: 3, name: "Mert Şahin", category: "PROGRAMMER", grade: 4, gpa: 2.8, github: null, rubric: [2, 3, 4, 3] },
  { n: 4, name: "Zeynep Arslan", category: "PROGRAMMER", grade: 1, gpa: 3.7, github: null, rubric: [3, 2, 3, 4] },
  { n: 5, name: "Can Yıldız", category: "DESIGNER", grade: 2, gpa: 3.0, github: null, rubric: [5, 4, 4, 4] },
  { n: 6, name: "Elif Demir", category: "DESIGNER", grade: 3, gpa: 2.9, github: null, rubric: [4, 3, 3, 5] },
] as const;

async function seedApplications(users: Record<DemoKey, string>) {
  const event = await prisma.event.findUniqueOrThrow({ where: { slug: "kamp-2027-bahar" } });
  if ((await prisma.application.count({ where: { eventId: event.id } })) > 0) return;

  try {
    await putObject("PRIVATE", "transcript/demo/ornek-transkript.pdf", DEMO_PDF, "application/pdf");
  } catch {
    console.warn("Depolamaya ulaşılamadı; örnek başvurular eklenmedi. (npm run storage:init sonrası seed'i tekrar çalıştırın)");
    return;
  }

  const departments = await prisma.department.findMany({ orderBy: { name: "asc" } });
  const passwordHash = await hashPassword(process.env.DEMO_PASSWORD ?? "GameJam-Demo-2027");
  const pastEvent = await prisma.event.findUniqueOrThrow({ where: { slug: "jam-2025" } });

  for (const a of demoApplicants) {
    const email = `aday${a.n}@ogr.gamejam.local`;
    const studentNumber = `20270010${a.n}`;
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name: a.name, passwordHash, emailVerifiedAt: new Date(), studentNumber },
    });
    const file = await prisma.fileObject.create({
      data: {
        bucket: "PRIVATE",
        storageKey: `transcript/demo/${a.n}-${Date.now()}.pdf`,
        originalName: "ornek-transkript.pdf",
        mimeType: "application/pdf",
        sizeBytes: DEMO_PDF.length,
        sha256: createHash("sha256").update(DEMO_PDF).digest("hex"),
        uploadedById: user.id,
        eventId: event.id,
      },
    });
    // Tüm örnek dosyalar aynı PDF'i gösterir.
    await putObject("PRIVATE", file.storageKey, DEMO_PDF, "application/pdf");
    const department = departments[a.n % departments.length];
    const application = await prisma.application.create({
      data: {
        eventId: event.id,
        userId: user.id,
        category: a.category,
        fullName: a.name,
        studentNumber,
        phone: `0555000000${a.n}`,
        facultyId: department.facultyId,
        departmentId: department.id,
        grade: a.grade,
        gpa: a.gpa,
        githubUrl: a.github ? `https://github.com/${a.github}` : null,
        motivation: "Oyun geliştirmeyi öğrenmek ve bir takımla oyun çıkarmak istiyorum.",
        transcriptFileId: file.id,
      },
    });
    await prisma.eventRoleAssignment.upsert({
      where: { eventId_userId_role: { eventId: event.id, userId: user.id, role: "APPLICANT" } },
      update: {},
      create: { eventId: event.id, userId: user.id, role: "APPLICANT" },
    });
    const [portfolio, experience, tech, motivation] = a.rubric;
    await prisma.applicationReview.create({
      data: { applicationId: application.id, reviewerId: users.organizer, portfolio, experience, tech, motivation },
    });

    // 3 numaralı aday geçen yıl reddedilmişti: "önceki ret" bonusunu gösterir (kabul testi 03).
    if (a.n === 3) {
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

// ── Eğitim oturumları ve yoklama (Game Jam 2026 Güz) ───────────

async function seedTrainings(users: Record<DemoKey, string>) {
  const event = await prisma.event.findUniqueOrThrow({ where: { slug: "jam-2026-guz" } });
  if ((await prisma.trainingSession.count({ where: { eventId: event.id } })) > 0) return;

  const hour = 60 * 60 * 1000;
  const at = (dayOffset: number, h: number) => {
    const d = days(dayOffset);
    d.setUTCHours(h - 3, 0, 0, 0); // Türkiye saati
    return d;
  };
  const now = Date.now();
  const sessions = [
    { title: "Oyun motoruna giriş: Godot", start: at(-25, 10), hours: 3, status: "PRESENT" as const },
    { title: "2D sanat ve sprite hazırlama", start: at(-18, 10), hours: 3, status: "LATE" as const },
    { title: "Oyun tasarımı ve seviye kurgusu", start: at(-11, 10), hours: 3, status: "ABSENT" as const },
    // QR yoklamayı denemek için şu an süren oturum
    { title: "Ek atölye: oyunu yayına hazırlama", start: new Date(now - 30 * 60 * 1000), hours: 2, status: null },
  ];

  for (const s of sessions) {
    const endsAt = new Date(s.start.getTime() + s.hours * hour);
    const session = await prisma.trainingSession.create({
      data: {
        eventId: event.id,
        title: s.title,
        description: "Uygulamalı oturum; bilgisayarınızı getirin.",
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

async function main() {
  await seedFaculties();
  const users = await seedUsers();
  await seedEvents(users);
  await seedApplications(users);
  await seedTrainings(users);

  console.log("Seed tamam:", {
    faculties: await prisma.faculty.count(),
    departments: await prisma.department.count(),
    users: await prisma.user.count(),
    events: await prisma.event.count(),
    roles: await prisma.eventRoleAssignment.count(),
    applications: await prisma.application.count(),
    trainings: await prisma.trainingSession.count(),
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
