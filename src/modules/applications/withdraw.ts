// Başvuruyu geri çekme ve katılımdan ayrılma (sunucu).
//
// Ayrılan kişinin rolü, takım üyeliği ve kontenjandaki yeri tek transaction içinde birlikte kapanır.
// Yer boşaldıysa ve yarışma henüz başlamadıysa sıradaki yedek davet edilir.

import type { ApplicationStatus } from "@/generated/prisma/client";
import { auditData } from "@/lib/audit";
import type { EventActor } from "@/lib/authz/permissions";
import { prisma } from "@/lib/db";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { notify } from "@/modules/notify/service";
import { removeMemberTx } from "@/modules/teams/service";
import { canWithdraw, WITHDRAWABLE } from "./eligibility";
import type { Applicant } from "./applicant-access";
import { inviteNextReserve } from "./selection-service";
import { loadApplyContext } from "./service";

async function withdraw(params: { applicationId: string; actorId: string | null; byOwner: boolean; reason: string; from: readonly ApplicationStatus[]; appUrl: string }) {
  const now = new Date();
  const application = await prisma.application.findUniqueOrThrow({
    where: { id: params.applicationId },
    include: { event: { select: { status: true, name: true, slug: true, phases: { where: { type: "COMPETITION" } } } } },
  });
  const competition = application.event.phases[0];
  if (!canWithdraw({ eventStatus: application.event.status, competitionEndsAt: competition?.endsAt ?? null, now })) {
    throw new ConflictError("Yarışma bittiği ya da etkinlik yayında olmadığı için katılım artık değiştirilemez.");
  }
  if (!params.from.includes(application.status)) throw new ConflictError("Bu başvurunun durumu bu işlem için uygun değil.");
  const hadSeat = application.status === "ACCEPTED" || application.status === "CONFIRMED";

  await prisma.$transaction(async (tx) => {
    // Koşullu güncelleme: bu sırada organizatör karar verdiyse hiçbir şey yazılmaz.
    const updated = await tx.application.updateMany({
      where: { id: application.id, status: application.status },
      data: { status: "WITHDRAWN", respondedAt: now, selectionRank: null, inviteTokenHash: null, inviteExpiresAt: null },
    });
    if (updated.count !== 1) throw new ConflictError("Başvuru bu sırada değişti. Sayfayı yenileyin.");
    // Hesabı olmayan başvuru sahibinin rolü ve takımı da yoktur.
    if (application.userId && params.actorId) {
      await tx.eventRoleAssignment.deleteMany({ where: { eventId: application.eventId, userId: application.userId, role: "PARTICIPANT" } });
      await removeMemberTx(tx, { eventId: application.eventId, userId: application.userId, actorId: params.actorId, reason: params.reason });
    }

    const { byOwner } = params;
    if (byOwner && hadSeat) {
      const organizers = await tx.eventRoleAssignment.findMany({ where: { eventId: application.eventId, role: "ORGANIZER" }, select: { userId: true } });
      await notify(tx, organizers.map((o) => o.userId), {
        eventId: application.eventId,
        title: `${application.fullName} katılımdan ayrıldı`,
        body: params.reason,
        link: `/yonetim/etkinlikler/${application.event.slug}/basvurular/${application.id}`,
      });
    } else if (!byOwner && application.userId) {
      await notify(tx, [application.userId], {
        eventId: application.eventId,
        title: `${application.event.name}: katılımınız sonlandırıldı`,
        body: params.reason,
      });
    }
    await tx.auditLog.create({
      data: auditData({
        actorId: params.actorId,
        eventId: application.eventId,
        action: byOwner ? "application.withdrawn" : "application.participant_removed",
        entityType: "Application",
        entityId: application.id,
        before: { status: application.status },
        after: { status: "WITHDRAWN", reason: params.reason },
      }),
    });
  });

  const jamStarted = competition ? competition.startsAt <= now : false;
  const reserveInvited = hadSeat && !jamStarted ? await inviteNextReserve(application.eventId, application.category, params.appUrl) : false;
  return { reserveInvited };
}

/** Öğrenci kendi başvurusunu geri çeker ya da onayladığı katılımdan vazgeçer. */
export async function withdrawOwnApplication(applicant: Applicant, eventId: string, appUrl: string) {
  const application = (await loadApplyContext(eventId, applicant)).existing;
  if (!application) throw new NotFoundError("Başvuru bulunamadı.");
  return withdraw({ applicationId: application.id, actorId: application.userId, byOwner: true, reason: "Kişi kendisi ayrıldı", from: WITHDRAWABLE, appUrl });
}

/** Organizatör, katılımını onaylamış kişiyi gerekçeyle etkinlikten çıkarır. */
export async function removeParticipant(actor: EventActor, applicationId: string, reason: string, appUrl: string) {
  const application = await prisma.application.findFirst({ where: { id: applicationId, eventId: actor.eventId }, select: { id: true } });
  if (!application) throw new NotFoundError("Başvuru bulunamadı.");
  if (reason.trim().length < 5) throw new ValidationError("Gerekçe yazın.", { reason: ["En az 5 karakterlik bir gerekçe yazın."] });
  return withdraw({ applicationId, actorId: actor.userId, byOwner: false, reason: reason.trim(), from: ["CONFIRMED"], appUrl });
}
