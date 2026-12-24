// Başvuru oluşturma ve güncelleme (sunucu).

import type { Prisma } from "@/generated/prisma/client";
import { auditData } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { isFilled, storeUpload } from "@/lib/storage/files";
import { domainsLabel, isAllowedStudentEmail, parseDomains } from "@/modules/accounts/email-domain";
import { consumeRateLimit } from "@/lib/rate-limit";
import { isPhaseOpen } from "@/modules/events/queries";
import { queueTemplatedEmail } from "@/modules/notify/service";
import { createLink, type Applicant } from "./applicant-access";
import type { ApplicationInput } from "./application.schema";
import { validateDynamicAnswers } from "./dynamic-fields";
import { applicationBlocker } from "./eligibility";
import { missingRequiredFields } from "./optional-fields";

export const DUPLICATE_APPLICATION = "Bu etkinliğe zaten başvurdunuz. Mevcut başvurunuzu başvuru süresi içinde güncelleyebilirsiniz.";

const NUMBER_TAKEN = "Bu öğrenci numarası başka bir hesapta ya da başvuruda kayıtlı.";
const numberTaken = () => new ValidationError(NUMBER_TAKEN, { studentNumber: [NUMBER_TAKEN] });

const isUniqueViolation = (err: unknown) => (err as { code?: string } | null)?.code === "P2002";

function giveApplicantRole(tx: Prisma.TransactionClient, eventId: string, userId: string) {
  return tx.eventRoleAssignment.upsert({
    where: { eventId_userId_role: { eventId, userId, role: "APPLICANT" } },
    update: {},
    create: { eventId, userId, role: "APPLICANT" },
  });
}

/** Başvuru sayfasının ihtiyaç duyduğu her şey. */
export async function loadApplyContext(eventId: string, applicant: Applicant) {
  const account = await prisma.user.findUnique({
    where: applicant.userId ? { id: applicant.userId } : { email: applicant.email },
    select: { id: true, email: true, name: true, isActive: true, emailVerifiedAt: true, studentNumber: true },
  });
  // Hesapsız başvuran, e-postasını kodla ya da kendisine gelen bağlantıyla kanıtlamıştır.
  const emailVerified = applicant.userId ? Boolean(account?.emailVerifiedAt) : true;
  // Doğrulanmamış hesabı başkası açmış olabilir; başvuru ona bağlanmaz.
  const linkedUserId = account?.emailVerifiedAt ? account.id : null;

  const [event, phaseOpen, existing, fields, departments] = await Promise.all([
    prisma.event.findUniqueOrThrow({ where: { id: eventId }, include: { settings: true, phases: { where: { type: "COMPETITION" } } } }),
    isPhaseOpen(eventId, "APPLICATION"),
    prisma.application.findFirst({
      where: { eventId, OR: [...(applicant.userId ? [{ userId: applicant.userId }] : []), ...(emailVerified ? [{ email: applicant.email }] : [])] },
      include: { answers: true, transcriptFile: { select: { id: true, originalName: true } } },
    }),
    prisma.applicationFormField.findMany({ where: { eventId, isActive: true }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] }),
    prisma.department.findMany({
      where: { isActive: true, faculty: { isActive: true } },
      include: { faculty: { select: { name: true } } },
      orderBy: [{ faculty: { name: "asc" } }, { name: "asc" }],
    }),
  ]);

  const allowedDomains = parseDomains(event.settings?.allowedEmailDomain);
  const blocker = account && !account.isActive ? "Bu e-postaya ait hesap pasif. Organizatöre başvurun." : applicationBlocker({
    eventStatus: event.status,
    applicationPhaseOpen: phaseOpen,
    emailVerified,
    emailDomainAllowed: isAllowedStudentEmail(applicant.email, allowedDomains),
    allowedDomains: domainsLabel(allowedDomains),
  });
  // Kabul/ret kararı verildikten sonra başvuru değiştirilemez.
  const editable = !blocker && (!existing || existing.status === "SUBMITTED");

  return { event, account, linkedUserId, phaseOpen, existing, fields, departments, blocker, editable };
}

export async function submitApplication(params: {
  applicant: Applicant;
  eventId: string;
  input: ApplicationInput;
  formData: FormData;
  appUrl: string;
}): Promise<{ created: boolean }> {
  const { applicant, eventId, input, formData } = params;
  const ctx = await loadApplyContext(eventId, applicant);
  const userId = ctx.linkedUserId;
  if (ctx.blocker) throw new ForbiddenError(ctx.blocker);
  if (!ctx.editable) throw new ConflictError("Başvurunuz değerlendirildiği için artık değiştirilemez.");

  const department = ctx.departments.find((d) => d.id === input.departmentId);
  if (!department) throw new ValidationError("Bölüm bulunamadı.", { departmentId: ["Listeden bölümünüzü seçin."] });

  if (userId && ctx.account?.studentNumber && ctx.account.studentNumber !== input.studentNumber) {
    throw new ValidationError("Öğrenci numarası hesabınızdakiyle aynı olmalı.", {
      studentNumber: [`Hesabınızdaki öğrenci numarası: ${ctx.account.studentNumber}`],
    });
  }

  const [numberOwner, numberApplied] = await Promise.all([
    prisma.user.findUnique({ where: { studentNumber: input.studentNumber }, select: { email: true } }),
    prisma.application.findUnique({ where: { eventId_studentNumber: { eventId, studentNumber: input.studentNumber } }, select: { email: true } }),
  ]);
  if ((numberOwner && numberOwner.email !== applicant.email) || (numberApplied && numberApplied.email !== applicant.email)) throw numberTaken();

  const dynamic = validateDynamicAnswers(ctx.fields, (name) => {
    const v = formData.get(name);
    return typeof v === "string" ? v : null;
  });
  const transcript = formData.get("transcript");
  const errors: Record<string, string[]> = { ...missingRequiredFields(ctx.event.settings?.requiredApplicationFields ?? [], input), ...dynamic.errors };
  if (!ctx.existing && !isFilled(transcript)) errors.transcript = ["Transkriptinizi PDF olarak yükleyin."];
  if (Object.keys(errors).length > 0) throw new ValidationError("Lütfen işaretli alanları düzeltin.", errors);

  if (!userId) await consumeRateLimit(`apply:${eventId}:${applicant.email}`, { limit: 20, windowMs: 60 * 60 * 1000 });

  // Dosya önce depolamaya yazılır; başvuru kaydı başarısız olsa bile kayıtsız dosya zarar vermez.
  const file = isFilled(transcript)
    ? await storeUpload({
        file: transcript,
        kind: "transcript",
        bucket: "PRIVATE",
        field: "transcript",
        uploadedById: userId,
        eventId,
      })
    : null;

  const data = {
    category: input.category,
    fullName: input.fullName,
    studentNumber: input.studentNumber,
    phone: input.phone,
    facultyId: department.facultyId,
    departmentId: department.id,
    grade: input.grade,
    gpa: input.gpa,
    githubUrl: input.githubUrl,
    portfolioUrl: input.portfolioUrl,
    experience: input.experience,
    technologies: input.technologies,
    motivation: input.motivation,
  };

  try {
    return await prisma.$transaction(async (tx) => {
      if (userId && !ctx.account?.studentNumber) {
        await tx.user.update({ where: { id: userId }, data: { studentNumber: input.studentNumber } });
      }

      if (ctx.existing) {
        // Koşullu güncelleme: bu sırada organizatör karar verdiyse değişiklik yapılmaz.
        const updated = await tx.application.updateMany({
          where: { id: ctx.existing.id, status: "SUBMITTED" },
          data: { ...data, ...(userId ? { userId } : {}), ...(file ? { transcriptFileId: file.id } : {}) },
        });
        if (updated.count !== 1) throw new ConflictError("Başvurunuz değerlendirildiği için artık değiştirilemez.");
        if (userId) await giveApplicantRole(tx, eventId, userId);
        await tx.applicationAnswer.deleteMany({ where: { applicationId: ctx.existing.id } });
        await tx.applicationAnswer.createMany({
          data: dynamic.answers.map((a) => ({ ...a, applicationId: ctx.existing!.id })),
        });
        await tx.auditLog.create({
          data: auditData({
            actorId: userId,
            eventId,
            action: "application.updated",
            entityType: "Application",
            entityId: ctx.existing.id,
          }),
        });
        return { created: false };
      }

      const application = await tx.application.create({
        data: { ...data, eventId, userId, email: applicant.email, transcriptFileId: file!.id },
      });
      await tx.applicationAnswer.createMany({
        data: dynamic.answers.map((a) => ({ ...a, applicationId: application.id })),
      });
      if (userId) await giveApplicantRole(tx, eventId, userId);
      await queueTemplatedEmail(tx, eventId, "application.received", { email: applicant.email, name: input.fullName }, {
        etkinlik: ctx.event.name,
        baglanti: userId ? `${params.appUrl}/panel` : await createLink(tx, eventId, applicant.email, params.appUrl),
      });
      await tx.auditLog.create({
        data: auditData({
          actorId: userId,
          eventId,
          action: "application.submitted",
          entityType: "Application",
          entityId: application.id,
          after: { category: input.category },
        }),
      });
      return { created: true };
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      if (JSON.stringify((err as { meta?: unknown }).meta ?? "").includes("studentNumber")) {
        throw numberTaken();
      }
      // Aynı anda iki başvuru gönderildiyse veritabanındaki benzersizlik kuralı ikincisini durdurur (kabul testi 01).
      throw new ConflictError(DUPLICATE_APPLICATION);
    }
    throw err;
  }
}

/** Başvuru sahibinin kendi başvuruları (panel). */
export function listMyApplications(userId: string) {
  return prisma.application.findMany({
    where: { userId },
    include: { event: { select: { name: true, slug: true, year: true } } },
    orderBy: { submittedAt: "desc" },
  });
}

export async function getEventIdBySlug(slug: string): Promise<string> {
  const event = await prisma.event.findUnique({ where: { slug }, select: { id: true } });
  if (!event) throw new NotFoundError("Etkinlik bulunamadı.");
  return event.id;
}
