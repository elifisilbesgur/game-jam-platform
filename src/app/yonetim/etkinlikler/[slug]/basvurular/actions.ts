"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { appUrl } from "@/lib/app-url";
import type { EventActor, EventPermission } from "@/lib/authz/permissions";
import { requireEventPermission } from "@/lib/authz/server";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { errorToFormState, parseForm, type FormState } from "@/lib/form-state";
import { flushEmailsAfterResponse } from "@/lib/mail/dispatch";
import { resendEmail } from "@/lib/mail/queue";
import { githubUsernameOf, refreshGithubProfile, saveReview, verifyStudent } from "@/modules/applications/evaluation";
import { applyRankingResults, manualDecision } from "@/modules/applications/selection-service";
import { removeParticipant } from "@/modules/applications/withdraw";
import { parseExtraCriteriaForm, parseExtraScores, parseWeightsForm, reviewSchema, scoringConfigFromSettings } from "@/modules/applications/selection";

async function run(
  eventId: string,
  permission: EventPermission,
  work: (actor: EventActor) => Promise<string | undefined>,
  options: { emails?: boolean } = {},
): Promise<FormState> {
  let message: string | undefined;
  try {
    const actor = await requireEventPermission(eventId, permission);
    message = await work(actor);
  } catch (err) {
    return errorToFormState(err);
  }
  if (options.emails) flushEmailsAfterResponse();
  revalidatePath("/", "layout");
  return { done: true, message: message ?? "Kaydedildi." };
}

const readFrom = (formData: FormData) => (name: string) => {
  const v = formData.get(name);
  return typeof v === "string" ? v : null;
};

export async function saveReviewAction(eventId: string, applicationId: string, _p: FormState, formData: FormData) {
  return run(eventId, "applications.review", async (actor) => {
    const { extra = [] } = scoringConfigFromSettings(await prisma.eventSettings.findUniqueOrThrow({ where: { eventId: actor.eventId } }));
    const input = parseForm(reviewSchema, formData);
    const { scores, errors } = parseExtraScores(extra, readFrom(formData));
    if (Object.keys(errors).length > 0) throw new ValidationError("Lütfen işaretli alanları düzeltin.", errors);
    await saveReview(actor, applicationId, input, scores);
    return "Puanınız kaydedildi.";
  });
}

export async function verifyStudentAction(eventId: string, applicationId: string, verified: boolean) {
  return run(eventId, "applications.review", async (actor) => {
    await verifyStudent(actor, applicationId, verified);
    return verified ? "Öğrencilik onaylandı." : "Onay kaldırıldı.";
  });
}

export async function refreshGithubAction(eventId: string, applicationId: string) {
  return run(eventId, "applications.review", async (actor) => {
    const application = await prisma.application.findFirst({ where: { id: applicationId, eventId: actor.eventId } });
    if (!application) throw new NotFoundError("Başvuru bulunamadı.");
    const username = githubUsernameOf(application.githubUrl);
    if (!username) throw new ValidationError("Bu başvuruda GitHub hesabı yok.");
    await refreshGithubProfile(username, actor.eventId);
    return "GitHub özeti güncellendi.";
  });
}

const decisionSchema = z.object({
  decision: z.enum(["ACCEPT", "RESERVE", "REJECT"], { error: "Karar seçin." }),
  reason: z.string().trim().max(1000, "En fazla 1000 karakter olabilir.").default(""),
});

export async function manualDecisionAction(eventId: string, applicationId: string, _p: FormState, formData: FormData) {
  return run(
    eventId,
    "applications.review",
    async (actor) => {
      const input = parseForm(decisionSchema, formData);
      await manualDecision(actor, applicationId, input.decision, input.reason, appUrl());
      return "Karar kaydedildi ve adaya e-posta kuyruğa eklendi.";
    },
    { emails: true },
  );
}

const removeSchema = z.object({ reason: z.string().trim().max(500, "En fazla 500 karakter olabilir.").default("") });

export async function removeParticipantAction(eventId: string, applicationId: string, _p: FormState, formData: FormData) {
  return run(
    eventId,
    "applications.review",
    async (actor) => {
      const { reason } = parseForm(removeSchema, formData);
      const { reserveInvited } = await removeParticipant(actor, applicationId, reason, appUrl());
      return reserveInvited ? "Katılımcı çıkarıldı; sıradaki yedeğe davet gönderiliyor." : "Katılımcı çıkarıldı; yeri boşaldı.";
    },
    { emails: true },
  );
}

export async function applyResultsAction(eventId: string) {
  return run(
    eventId,
    "applications.review",
    async (actor) => {
      const s = await applyRankingResults(actor, appUrl());
      const failed = s.failed.length ? ` ${s.failed.length} işlem yapılamadı: ${[...new Set(s.failed)].join(" ")}` : "";
      return `${s.accepted} kabul, ${s.reserve} yedek, ${s.rejected} ret kararı uygulandı.${failed}`;
    },
    { emails: true },
  );
}

export async function resendEmailAction(eventId: string, emailId: string) {
  return run(
    eventId,
    "applications.review",
    async (actor) => {
      if (!(await resendEmail(emailId, actor.eventId))) throw new NotFoundError("E-posta bulunamadı.");
      return "E-posta yeniden gönderim sırasına alındı.";
    },
    { emails: true },
  );
}

const dictionarySchema = z.object({
  strong: z.string().default(""),
  weak: z.string().default(""),
});

const splitWords = (v: string) => [...new Set(v.split(",").map((w) => w.trim().toLowerCase()).filter(Boolean))];

export async function saveScoringAction(eventId: string, _p: FormState, formData: FormData) {
  return run(eventId, "event.edit", async (actor) => {
    const read = readFrom(formData);
    const before = await prisma.eventSettings.findUniqueOrThrow({ where: { eventId: actor.eventId } });
    const existing = scoringConfigFromSettings(before).extra ?? [];
    const { criteria, errors: criteriaErrors } = parseExtraCriteriaForm([...existing.map((c) => c.id), "yeni"], read);
    const { weights, errors: weightErrors } = parseWeightsForm(read, criteria);
    const errors = { ...criteriaErrors, ...weightErrors };
    // Yeni satırın kimliği formdan gelmez, burada üretilir.
    const extraCriteria = criteria.map((c) => (c.id === "yeni" ? { ...c, id: randomUUID() } : c));
    if (Object.keys(errors).length > 0) throw new ValidationError("Ağırlıklar kaydedilmedi: her kategoride toplam 100 olmalı.", errors);
    const dict = parseForm(dictionarySchema, formData);
    const strong = splitWords(dict.strong);
    const weak = splitWords(dict.weak);
    if (strong.length === 0) throw new ValidationError("Güçlü kelime listesi boş olamaz.", { strong: ["En az bir kelime girin."] });
    await prisma.eventSettings.update({
      where: { eventId: actor.eventId },
      data: { scoringWeights: weights, extraCriteria: extraCriteria as unknown as Prisma.InputJsonValue, gameKeywords: { strong, weak } },
    });
    await prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        eventId: actor.eventId,
        action: "event.scoring_updated",
        entityType: "EventSettings",
        entityId: actor.eventId,
        before: { weights: before.scoringWeights, extraCriteria: existing.map((c) => ({ label: c.label, weights: c.weights })) },
        after: { weights, extraCriteria: extraCriteria.map((c) => ({ label: c.label, weights: c.weights })), strong, weak },
      },
    });
    return "Puanlama ayarları kaydedildi.";
  });
}
