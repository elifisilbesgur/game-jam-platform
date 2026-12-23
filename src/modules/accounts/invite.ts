// Yöneticinin hesap açması: öğrenci e-postası olmayan jüri, eğitmen ve organizatörler için.
//
// - Yönetici şifre belirlemez ve görmez. Kişiye süreli, tek kullanımlık etkinleştirme bağlantısı gider.
// - Kişi bağlantıdan kendi şifresini belirler; bağlantı e-postaya geldiği için adres de doğrulanmış olur.
// - Şifresi belirlenmemiş hesapla giriş yapılamaz (passwordHash boştur).

import { z } from "zod";
import { auditData } from "@/lib/audit";
import { hashPassword } from "@/lib/auth/password";
import { generateToken, hashToken } from "@/lib/auth/tokens";
import { prisma } from "@/lib/db";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { escapeHtml } from "@/lib/mail/mailer";
import { emailData } from "@/lib/mail/queue";
import type { Prisma } from "@/generated/prisma/client";

export const ACTIVATION_TTL_HOURS = 72;
export const INVALID_ACTIVATION_LINK =
  "Etkinleştirme bağlantısı geçersiz, kullanılmış ya da süresi dolmuş. Giriş sayfasındaki \"Şifremi unuttum\" ile yeni bağlantı alabilirsiniz.";
const EMAIL_TAKEN = "Bu e-posta adresiyle zaten bir hesap var.";

export const createUserSchema = z.object({
  name: z.string().trim().min(3, "Ad ve soyadı girin.").max(100, "En fazla 100 karakter olabilir."),
  email: z.string().trim().toLowerCase().pipe(z.email("Geçerli bir e-posta adresi girin.")),
});

function activationMail(to: string, name: string, link: string, opts: { hours: number; intro: string }) {
  return {
    kind: "account.activation",
    to,
    subject: "Game Jam Platformu hesabınızı etkinleştirin",
    text: [
      `Merhaba ${name},`,
      "",
      opts.intro,
      `Şifrenizi belirlemek için bağlantıyı açın (${opts.hours} saat geçerlidir, tek kullanımlıktır):`,
      "",
      link,
    ].join("\n"),
    html: `<p>Merhaba ${escapeHtml(name)},</p>
<p>${escapeHtml(opts.intro)}</p>
<p><a href="${escapeHtml(link)}">Şifremi belirle ve hesabımı etkinleştir</a></p>
<p>Bağlantı ${opts.hours} saat geçerlidir ve yalnızca bir kez kullanılabilir.</p>`,
  };
}

/** Yeni bağlantı üretir; kişinin önceki kullanılmamış bağlantıları geçersiz olur. */
export async function queueActivation(
  tx: Prisma.TransactionClient,
  user: { id: string; email: string; name: string },
  appUrl: string,
  opts: { hours: number; intro: string } = { hours: ACTIVATION_TTL_HOURS, intro: "Sizin için Game Jam Platformu'nda bir hesap açıldı." },
) {
  const token = generateToken();
  const now = new Date();
  await tx.authToken.updateMany({ where: { userId: user.id, type: "ACTIVATION", usedAt: null }, data: { usedAt: now } });
  await tx.authToken.create({
    data: {
      userId: user.id,
      type: "ACTIVATION",
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + opts.hours * 60 * 60 * 1000),
    },
  });
  const link = `${appUrl}/hesap-etkinlestir?token=${encodeURIComponent(token)}`;
  await tx.emailMessage.create({ data: emailData(activationMail(user.email, user.name, link, opts)) });
}

export async function createUserByAdmin(actorId: string, input: z.infer<typeof createUserSchema>, appUrl: string): Promise<string> {
  const taken = () => new ValidationError(EMAIL_TAKEN, { email: [EMAIL_TAKEN] });
  if (await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } })) throw taken();
  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { email: input.email, name: input.name } });
      await queueActivation(tx, user, appUrl);
      await tx.auditLog.create({
        data: auditData({ actorId, action: "user.create", entityType: "User", entityId: user.id, after: input }),
      });
      return user.id;
    });
  } catch (err) {
    // Aynı adres için iki istek aynı anda gelirse veritabanındaki benzersizlik kuralı ikincisini durdurur.
    if ((err as { code?: string }).code === "P2002") throw taken();
    throw err;
  }
}

export async function resendActivation(actorId: string, userId: string, appUrl: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Kullanıcı bulunamadı.");
  if (user.passwordHash) throw new ConflictError("Bu hesap zaten etkinleştirilmiş.");
  if (!user.isActive) throw new ConflictError("Pasif hesaba bağlantı gönderilemez. Önce hesabı etkinleştirin.");
  await prisma.$transaction(async (tx) => {
    await queueActivation(tx, user, appUrl);
    await tx.auditLog.create({ data: auditData({ actorId, action: "user.activation_resent", entityType: "User", entityId: user.id }) });
  });
}

/** Bağlantı tek kullanımlıktır: token kullanıldı olarak işaretlenmeden şifre yazılmaz. */
export async function activateAccount(token: string, newPassword: string): Promise<void> {
  const record = await prisma.authToken.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: { select: { isActive: true } } } });
  if (!record || record.type !== "ACTIVATION" || !record.user.isActive || record.usedAt || record.expiresAt <= new Date()) {
    throw new ValidationError(INVALID_ACTIVATION_LINK);
  }
  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction(async (tx) => {
    const now = new Date();
    const consumed = await tx.authToken.updateMany({ where: { id: record.id, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
    if (consumed.count !== 1) throw new ValidationError(INVALID_ACTIVATION_LINK);
    // Şifre bu arada başka yolla (şifre sıfırlama) belirlendiyse eski bağlantı onu değiştiremez.
    const updated = await tx.user.updateMany({
      where: { id: record.userId, passwordHash: null },
      data: { passwordHash, emailVerifiedAt: now, mustChangePassword: false },
    });
    if (updated.count !== 1) throw new ValidationError(INVALID_ACTIVATION_LINK);
    await tx.auditLog.create({
      data: auditData({ actorId: record.userId, action: "user.activated_by_link", entityType: "User", entityId: record.userId }),
    });
  });
}
