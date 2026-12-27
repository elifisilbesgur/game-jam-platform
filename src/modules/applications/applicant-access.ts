// Hesabı olmayan başvuru sahibinin kendi başvurusuna erişimi (sunucu).
//
// 1. Öğrenci e-postasını yazar, adresine 10 dakika geçerli 6 haneli bir kod gider.
// 2. Doğru kod, tarayıcıya yalnızca o etkinlik ve o e-posta için geçerli kısa süreli bir erişim verir.
// 3. "Başvurunuz alındı" e-postasındaki bağlantı da aynı erişimi açar.
// Kodun ve token'ların yalnızca özeti saklanır. Adrese ait hesap olup olmadığı hiçbir cevapta söylenmez.

import { randomInt, randomUUID } from "node:crypto";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { prisma } from "@/lib/db";
import { ForbiddenError, ValidationError } from "@/lib/errors";
import { emailData } from "@/lib/mail/queue";
import { consumeRateLimit } from "@/lib/rate-limit";
import { domainsLabel, isAllowedStudentEmail, parseDomains } from "@/modules/accounts/email-domain";
import { isPhaseOpen } from "@/modules/events/queries";

const MINUTE = 60 * 1000;
export const CODE_TTL_MINUTES = 10;
export const MAX_CODE_ATTEMPTS = 5;
export const MAX_CODES_PER_HOUR = 5;
export const APPLICANT_SESSION_TTL_MS = 4 * 60 * MINUTE;
const LINK_TTL_MS = 180 * 24 * 60 * MINUTE;

/** Başvuru işlemini yapan kişi. Hesabıyla girmediyse userId boştur ve e-postası kanıtlanmıştır. */
export interface Applicant {
  userId: string | null;
  email: string;
}

export const INVALID_CODE = "Kod hatalı ya da süresi dolmuş. Yeni kod isteyebilirsiniz.";
export const INVALID_LINK =
  "Bağlantı geçersiz ya da süresi dolmuş. Kabul edildiyseniz hesabınızla giriş yapın; değilse başvuru sayfasından e-postanıza kod isteyin.";

export const applicantEmailSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Geçerli bir e-posta adresi girin.")),
});
export const applicantCodeSchema = applicantEmailSchema.extend({
  code: z.string().transform((v) => v.replace(/\s/g, "")).pipe(z.string().regex(/^\d{6}$/, "E-postanızdaki 6 haneli kodu yazın.")),
});

/** Kod kısa olduğu için kaydın kimliğiyle birlikte özetlenir; aynı kod iki kayıtta aynı özeti vermez. */
const codeHash = (id: string, code: string) => hashToken(`${id}:${code}`);

/**
 * Kısa, bağlantısız ve yalnızca düz metin: okul posta filtreleri biçimli HTML'i ve konuda kod taşıyan
 * e-postaları oltalama sanıp kutuya düşürmeden ayırabiliyor.
 */
function codeMail(to: string, eventName: string, code: string) {
  return {
    kind: "application.code",
    to,
    subject: "Game Jam başvuru kodunuz",
    text: [
      `Başvuru kodunuz: ${code}`,
      "",
      `Etkinlik: ${eventName}`,
      `Kod ${CODE_TTL_MINUTES} dakika geçerlidir ve bir kez kullanılır. Bu kodu siz istemediyseniz bu e-postayı yok sayın.`,
    ].join("\n"),
  };
}

export async function requestCode(eventId: string, email: string, ip: string | null): Promise<void> {
  const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId }, include: { settings: true } });
  const domains = parseDomains(event.settings?.allowedEmailDomain);
  if (event.status === "DRAFT") throw new ForbiddenError("Bu etkinlik başvuruya açık değil.");
  if (!isAllowedStudentEmail(email, domains)) {
    throw new ValidationError("Yalnızca üniversite öğrenci e-postasıyla başvurulabilir.", { email: [`Öğrenci e-postanızı yazın (${domainsLabel(domains)}).`] });
  }
  // Süre bittikten sonra yalnızca başvurmuş olanlar sonucunu görmek için kod alır; diğerlerine de aynı cevap verilir.
  await consumeRateLimit(`apply-code:${eventId}:${email}`, { limit: MAX_CODES_PER_HOUR, windowMs: 60 * MINUTE });
  if (ip) await consumeRateLimit(`apply-code-ip:${ip}`, { limit: 100, windowMs: 60 * MINUTE });
  if (!(await isPhaseOpen(eventId, "APPLICATION")) && !(await prisma.application.findUnique({ where: { eventId_email: { eventId, email } }, select: { id: true } }))) return;

  const id = randomUUID();
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const now = new Date();
  await prisma.$transaction([
    prisma.applicantToken.updateMany({ where: { eventId, email, type: "CODE", usedAt: null }, data: { usedAt: now } }),
    prisma.applicantToken.create({
      data: { id, eventId, email, type: "CODE", tokenHash: codeHash(id, code), expiresAt: new Date(now.getTime() + CODE_TTL_MINUTES * MINUTE) },
    }),
    prisma.emailMessage.create({ data: emailData({ ...codeMail(email, event.name, code), eventId }) }),
  ]);
}

async function createSession(db: Prisma.TransactionClient, eventId: string, email: string) {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + APPLICANT_SESSION_TTL_MS);
  await db.applicantToken.create({ data: { eventId, email, type: "SESSION", tokenHash: hashToken(token), expiresAt } });
  return { token, expiresAt };
}

export async function verifyCode(eventId: string, email: string, code: string) {
  const invalid = () => new ValidationError(INVALID_CODE, { code: [INVALID_CODE] });
  const now = new Date();
  const record = await prisma.applicantToken.findFirst({
    where: { eventId, email, type: "CODE", usedAt: null, expiresAt: { gt: now } },
    orderBy: { createdAt: "desc" },
  });
  if (!record) throw invalid();
  // Deneme hakkı karşılaştırmadan önce harcanır; aynı anda gelen denemeler sınırı aşamaz.
  const counted = await prisma.applicantToken.updateMany({
    where: { id: record.id, usedAt: null, attempts: { lt: MAX_CODE_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count !== 1 || record.tokenHash !== codeHash(record.id, code)) throw invalid();
  return prisma.$transaction(async (tx) => {
    const consumed = await tx.applicantToken.updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: now } });
    if (consumed.count !== 1) throw invalid();
    return createSession(tx, eventId, email);
  });
}

/** Çerezdeki erişim bu etkinlik için geçerliyse başvuru sahibinin e-postası. */
export async function findApplicantSession(eventId: string, token: string): Promise<string | null> {
  const record = await prisma.applicantToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!record || record.type !== "SESSION" || record.eventId !== eventId || record.expiresAt <= new Date()) return null;
  return record.email;
}

export async function hasLiveApplicantSession(token: string): Promise<boolean> {
  const record = await prisma.applicantToken.findUnique({ where: { tokenHash: hashToken(token) } });
  return record?.type === "SESSION" && record.expiresAt > new Date();
}

export async function endApplicantSession(token: string): Promise<void> {
  await prisma.applicantToken.deleteMany({ where: { tokenHash: hashToken(token), type: "SESSION" } });
}

/** E-postaya konacak "başvurumu aç" bağlantısı. */
export async function createLink(db: Prisma.TransactionClient, eventId: string, email: string, appUrl: string): Promise<string> {
  const token = generateToken();
  await db.applicantToken.create({
    data: { eventId, email, type: "LINK", tokenHash: hashToken(token), expiresAt: new Date(Date.now() + LINK_TTL_MS) },
  });
  return `${appUrl}/basvuru-takip?token=${encodeURIComponent(token)}`;
}

/** Bağlantı, başvuru sonuçlanana kadar birden çok kez açılabilir; hesap açılınca silinir. */
export async function openLink(token: string) {
  const record = await prisma.applicantToken.findUnique({ where: { tokenHash: hashToken(token) }, include: { event: { select: { slug: true } } } });
  if (!record || record.type !== "LINK" || record.expiresAt <= new Date()) throw new ValidationError(INVALID_LINK);
  return { slug: record.event.slug, ...(await createSession(prisma, record.eventId, record.email)) };
}
