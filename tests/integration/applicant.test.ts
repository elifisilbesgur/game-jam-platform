// Hesapsız başvuru ve kabulde açılan hesap (madde 03 ve 05).

import { afterAll, expect, it, vi } from "vitest";
import { cleanup, event, hoursFromNow, member, tag, user } from "./acceptance/fixtures";
import { db, describeDb } from "./helpers";

vi.mock("@/lib/storage/s3", async (orig) => ({ ...(await orig<typeof import("@/lib/storage/s3")>()), putObject: vi.fn(async () => undefined) }));

const APP_URL = "http://test.local";
const opened: { emails: string[]; departments: { id: string; facultyId: string }[] } = { emails: [], departments: [] };

afterAll(async () => {
  await cleanup();
  const prisma = await db();
  await prisma.emailMessage.deleteMany({ where: { to: { in: opened.emails } } });
  const users = (await prisma.user.findMany({ where: { email: { in: opened.emails } }, select: { id: true } })).map((u) => u.id);
  await prisma.auditLog.deleteMany({ where: { OR: [{ actorId: { in: users } }, { entityId: { in: users } }] } });
  await prisma.user.deleteMany({ where: { id: { in: users } } });
  for (const d of opened.departments) {
    await prisma.department.delete({ where: { id: d.id } });
    await prisma.faculty.delete({ where: { id: d.facultyId } });
  }
});

const newEmail = () => {
  const email = `aday-${tag()}@int.gamejam.local`;
  opened.emails.push(email);
  return email;
};

async function mail(to: string, kind: string) {
  const prisma = await db();
  return prisma.emailMessage.findFirstOrThrow({ where: { to, kind }, orderBy: { createdAt: "desc" } });
}
const tokenIn = (text: string) => decodeURIComponent(/token=([^\s"&]+)/.exec(text)![1]!);
const codeIn = (text: string) => /\b(\d{6})\b/.exec(text)![1]!;

async function apply(eventId: string, email: string, studentNumber = String(Math.floor(1e9 + Math.random() * 8e9)), userId: string | null = null) {
  const prisma = await db();
  const { submitApplication } = await import("@/modules/applications/service");
  const { applicationSchema } = await import("@/modules/applications/application.schema");
  const department = await prisma.department.create({ data: { name: "Bölüm", faculty: { create: { name: `Hesapsız ${tag()}` } } } });
  opened.departments.push(department);
  const input = applicationSchema.parse({
    fullName: "Deniz Kaya", studentNumber, phone: "05321112233", departmentId: department.id, grade: "2", gpa: "3,1", category: "PROGRAMMER",
    githubUrl: "", portfolioUrl: "", experience: "", technologies: "", motivation: "Öğrenmek istiyorum.",
  });
  const formData = new FormData();
  formData.set("transcript", new File([new TextEncoder().encode("%PDF-1.4\n%%EOF")], "t.pdf", { type: "application/pdf" }));
  return submitApplication({ applicant: { userId, email }, eventId, input, formData, appUrl: APP_URL });
}

async function decide(eventId: string, email: string, decision: "ACCEPT" | "RESERVE" | "REJECT") {
  const prisma = await db();
  const { manualDecision } = await import("@/modules/applications/selection-service");
  const { actor } = await member(eventId, "ORGANIZER");
  const app = await prisma.application.findUniqueOrThrow({ where: { eventId_email: { eventId, email } } });
  await manualDecision(actor, app.id, decision, "Test: elle karar gerekçesi", APP_URL);
  return prisma.application.findUniqueOrThrow({ where: { id: app.id }, include: { user: true, transcriptFile: true } });
}

describeDb("E-posta kodu", () => {
  it("doğru kod yalnızca bir kez ve yalnızca o etkinlikte erişim verir", async () => {
    const { findApplicantSession, requestCode, verifyCode } = await import("@/modules/applications/applicant-access");
    const [e, other] = [await event(), await event()];
    const email = newEmail();
    await requestCode(e.id, email, null);
    const message = await mail(email, "application.code");
    const code = codeIn(message.text);
    // Okul filtresine takılmaması için düz metin; kod konuda görünmez.
    expect(message.html).toBeNull();
    expect(message.subject).not.toContain(code);
    const access = await verifyCode(e.id, email, code);
    expect(await findApplicantSession(e.id, access.token)).toBe(email);
    expect(await findApplicantSession(other.id, access.token)).toBeNull();
    await expect(verifyCode(e.id, email, code)).rejects.toThrow(/süresi dolmuş/);
  });

  it("beş hatalı denemeden sonra doğru kod da kabul edilmez; süresi dolan kod geçersizdir", async () => {
    const { requestCode, verifyCode } = await import("@/modules/applications/applicant-access");
    const prisma = await db();
    const e = await event();
    const email = newEmail();
    await requestCode(e.id, email, null);
    const code = codeIn((await mail(email, "application.code")).text);
    const wrong = code === "000000" ? "111111" : "000000";
    const tries = await Promise.allSettled(Array.from({ length: 5 }, () => verifyCode(e.id, email, wrong)));
    expect(tries.every((t) => t.status === "rejected")).toBe(true);
    await expect(verifyCode(e.id, email, code)).rejects.toThrow(/hatalı/);

    await requestCode(e.id, email, null);
    const fresh = await prisma.applicantToken.findFirstOrThrow({ where: { eventId: e.id, email, type: "CODE", usedAt: null } });
    await prisma.applicantToken.update({ where: { id: fresh.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const sent = await prisma.emailMessage.findMany({ where: { to: email, kind: "application.code" } });
    for (const m of sent) await expect(verifyCode(e.id, email, codeIn(m.text))).rejects.toThrow(/hatalı/);
  });

  it("öğrenci adresi olmayana kod gitmez; saatlik sınır vardır; süre bitince başvurmamışa kod gitmez", async () => {
    const { requestCode } = await import("@/modules/applications/applicant-access");
    const prisma = await db();
    const e = await event();
    await expect(requestCode(e.id, "biri@gmail.com", null)).rejects.toThrow(/öğrenci e-postasıyla/);
    const email = newEmail();
    for (let i = 0; i < 5; i++) await requestCode(e.id, email, null);
    await expect(requestCode(e.id, email, null)).rejects.toThrow(/Çok fazla/);
    const closed = await event({ phases: { APPLICATION: [hoursFromNow(-48), hoursFromNow(-24)] } });
    const late = newEmail();
    await requestCode(closed.id, late, null);
    expect(await prisma.emailMessage.count({ where: { to: late } })).toBe(0);
  });
});

describeDb("Hesapsız başvuru ve kabulde açılan hesap", () => {
  it("başvuru hesap açmaz; aynı e-posta ya da öğrenci numarasıyla ikinci başvuru engellenir", async () => {
    const prisma = await db();
    const e = await event();
    const [email, second] = [newEmail(), newEmail()];
    const results = await Promise.allSettled([apply(e.id, email, "2027555001"), apply(e.id, email, "2027555001")]);
    expect(results.filter((r) => r.status === "fulfilled" && r.value.created)).toHaveLength(1);
    expect(await prisma.user.count({ where: { email } })).toBe(0);
    expect(await prisma.application.count({ where: { eventId: e.id } })).toBe(1);
    await expect(apply(e.id, second, "2027555001")).rejects.toThrow(/öğrenci numarası/i);
    expect((await apply(e.id, email, "2027555001")).created).toBe(false);
  });

  it("e-postadaki bağlantı başvuruyu açar; ret ve yedekte hesap açılmaz, kabulde açılır ve bağlantı kapanır", async () => {
    const { findApplicantSession, openLink } = await import("@/modules/applications/applicant-access");
    const { activateAccount } = await import("@/modules/accounts/invite");
    const { respondToInvitation } = await import("@/modules/applications/selection-service");
    const prisma = await db();
    const e = await event();
    const [email, rejected] = [newEmail(), newEmail()];
    await apply(e.id, email);
    await apply(e.id, rejected);
    const link = tokenIn((await mail(email, "application.received")).text);
    const access = await openLink(link);
    expect(access.slug).toBe(e.slug);
    expect(await findApplicantSession(e.id, access.token)).toBe(email);

    expect((await decide(e.id, rejected, "REJECT")).user).toBeNull();
    expect((await decide(e.id, email, "RESERVE")).user).toBeNull();
    expect(await prisma.user.count({ where: { email: { in: [email, rejected] } } })).toBe(0);
    expect((await openLink(tokenIn((await mail(email, "application.reserve")).text))).slug).toBe(e.slug);

    const accepted = await decide(e.id, email, "ACCEPT");
    expect(accepted.user).toMatchObject({ email, name: "Deniz Kaya", passwordHash: null, studentNumber: accepted.studentNumber });
    expect(accepted.transcriptFile.uploadedById).toBe(accepted.userId);
    await expect(openLink(link)).rejects.toThrow(/geçersiz/);
    expect(await findApplicantSession(e.id, access.token)).toBeNull();

    const activation = tokenIn((await mail(email, "account.activation")).text);
    await activateAccount(activation, "YeniSifre-2027");
    await expect(activateAccount(activation, "BaskaSifre-2027")).rejects.toThrow(/geçersiz/);
    await respondToInvitation(tokenIn((await mail(email, "application.accepted")).text), true, APP_URL);
    expect(await prisma.eventRoleAssignment.count({ where: { eventId: e.id, userId: accepted.userId!, role: "PARTICIPANT" } })).toBe(1);
  });

  it("adreste doğrulanmış hesap varsa ikinci hesap açılmaz, etkinleştirme e-postası gitmez", async () => {
    const prisma = await db();
    const e = await event();
    const u = await user();
    await prisma.user.update({ where: { id: u.id }, data: { emailVerifiedAt: new Date(), passwordHash: "mevcut" } });
    await apply(e.id, u.email);
    const app = await decide(e.id, u.email, "ACCEPT");
    expect(app.userId).toBe(u.id);
    expect(app.user?.passwordHash).toBe("mevcut");
    expect(await prisma.emailMessage.count({ where: { to: u.email, kind: "account.activation" } })).toBe(0);
  });

  it("adresi doğrulamadan önce başkası hesap açtıysa başvuruyu göremez; kabulde şifresi ve oturumu silinir", async () => {
    const { loadApplyContext } = await import("@/modules/applications/service");
    const prisma = await db();
    const e = await event();
    const squatter = await user();
    await prisma.user.update({ where: { id: squatter.id }, data: { passwordHash: "saldirgan" } });
    await prisma.session.create({ data: { id: `oturum-${tag()}`, userId: squatter.id, expiresAt: hoursFromNow(24) } });
    await apply(e.id, squatter.email);
    expect((await loadApplyContext(e.id, { userId: squatter.id, email: squatter.email })).existing).toBeNull();
    const app = await decide(e.id, squatter.email, "ACCEPT");
    expect(app.userId).toBe(squatter.id);
    expect(app.user?.passwordHash).toBeNull();
    expect(await prisma.session.count({ where: { userId: squatter.id } })).toBe(0);
    expect(await prisma.emailMessage.count({ where: { to: squatter.email, kind: "account.activation" } })).toBe(1);
  });

  it("hesapsız başvuran başvurusunu geri çekebilir", async () => {
    const { withdrawOwnApplication } = await import("@/modules/applications/withdraw");
    const prisma = await db();
    const e = await event();
    const email = newEmail();
    await apply(e.id, email);
    await withdrawOwnApplication({ userId: null, email }, e.id, APP_URL);
    expect((await prisma.application.findUniqueOrThrow({ where: { eventId_email: { eventId: e.id, email } } })).status).toBe("WITHDRAWN");
  });
});
