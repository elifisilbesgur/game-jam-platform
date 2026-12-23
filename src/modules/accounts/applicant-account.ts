// Kabul edilen öğrencinin hesabı (madde 05): kabul kararıyla aynı transaction içinde açılır.
//
// - Hesap yoksa oluşturulur; şifresizdir. Öğrenci şifresini süreli, tek kullanımlık bağlantıdan belirler.
// - Aynı e-postada doğrulanmış hesap varsa başvuru ona bağlanır, ikinci hesap açılmaz.
// - Adres daha önce doğrulanmadan kullanılmışsa o hesabı başkası açmış olabilir: eski şifre ve oturumlar
//   silinir, hesabı yalnızca e-postanın gerçek sahibi etkinleştirebilir.

import type { Prisma } from "@/generated/prisma/client";
import { auditData } from "@/lib/audit";
import { ConflictError } from "@/lib/errors";
import { ACTIVATION_TTL_HOURS, queueActivation } from "./invite";

interface AcceptedApplication {
  id: string;
  eventId: string;
  userId: string | null;
  email: string;
  fullName: string;
  studentNumber: string;
  transcriptFileId: string;
  event: { name: string };
}

export async function openAccountForApplicant(
  tx: Prisma.TransactionClient,
  application: AcceptedApplication,
  ctx: { actorId: string | null; appUrl: string; validDays: number },
): Promise<string> {
  let user = await tx.user.findUnique({ where: application.userId ? { id: application.userId } : { email: application.email } });

  if (!application.userId) {
    const now = new Date();
    if (!user) {
      const numberTaken = await tx.user.findUnique({ where: { studentNumber: application.studentNumber }, select: { id: true } });
      try {
        user = await tx.user.create({
          data: {
            email: application.email,
            name: application.fullName,
            studentNumber: numberTaken ? null : application.studentNumber,
            emailVerifiedAt: now,
          },
        });
      } catch (err) {
        if ((err as { code?: string }).code === "P2002") throw new ConflictError("Bu öğrencinin hesabı şu anda açılıyor. Biraz sonra yeniden deneyin.");
        throw err;
      }
      await tx.auditLog.create({
        data: auditData({
          actorId: ctx.actorId,
          eventId: application.eventId,
          action: "user.create",
          entityType: "User",
          entityId: user.id,
          after: { email: user.email, name: user.name, reason: "Başvurusu kabul edildi" },
        }),
      });
    } else if (!user.emailVerifiedAt) {
      await tx.session.deleteMany({ where: { userId: user.id } });
      await tx.authToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: now } });
      user = await tx.user.update({ where: { id: user.id }, data: { passwordHash: null, name: application.fullName, emailVerifiedAt: now } });
    }
    await tx.application.update({ where: { id: application.id }, data: { userId: user.id } });
    await tx.fileObject.update({ where: { id: application.transcriptFileId }, data: { uploadedById: user.id } });
    await tx.eventRoleAssignment.upsert({
      where: { eventId_userId_role: { eventId: application.eventId, userId: user.id, role: "APPLICANT" } },
      update: {},
      create: { eventId: application.eventId, userId: user.id, role: "APPLICANT" },
    });
    // Bundan sonra hesabıyla girer; hesapsız erişim kapanır.
    await tx.applicantToken.deleteMany({ where: { eventId: application.eventId, email: application.email } });
  }

  if (!user) throw new ConflictError("Başvuru sahibinin hesabı bulunamadı.");
  if (!user.passwordHash && user.isActive) {
    await queueActivation(tx, user, ctx.appUrl, {
      hours: Math.max(ACTIVATION_TTL_HOURS, ctx.validDays * 24),
      intro: `${application.event.name} başvurunuz kabul edildiği için Game Jam Platformu'nda hesabınız açıldı.`,
    });
  }
  return user.id;
}
