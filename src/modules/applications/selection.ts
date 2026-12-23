// Aday değerlendirme ve seçimin saf kuralları (veritabanından bağımsız, birim testli).
//
// Puan hesabı scoring/application-score.ts içindedir; burada:
// - etkinlik ayarlarından puanlama yapılandırması üretilir,
// - "önceki yıl reddedildi" bilgisi bulunur,
// - mevcut kararlar dikkate alınarak asil/yedek/ret planı çıkarılır,
// - elle verilen kararın sıralamadan sapıp sapmadığı belirlenir.

import { z } from "zod";
import type { ApplicationStatus } from "@/generated/prisma/client";
import { compareApplicants, extraWeightTotal, validateWeights, type ApplicantScore } from "./scoring/application-score";
import { DEFAULT_GAME_DICTIONARY, type KeywordDictionary } from "./scoring/game-keywords";
import { CRITERIA, DEFAULT_SCORING_CONFIG, type Category, type ExtraCriterion, type ScoringConfig } from "./scoring/types";

const weightsSchema = z.object(
  Object.fromEntries(CRITERIA.map((k) => [k, z.number().min(0)])) as Record<(typeof CRITERIA)[number], z.ZodNumber>,
);
const storedWeightsSchema = z.object({ PROGRAMMER: weightsSchema, DESIGNER: weightsSchema });

const extraCriteriaSchema = z.array(
  z.object({ id: z.string().min(1), label: z.string().min(1), weights: z.object({ PROGRAMMER: z.number().min(0), DESIGNER: z.number().min(0) }) }),
);

/** Etkinlik ayarlarından puanlama yapılandırması. Kayıtlı ağırlıklar bozuksa varsayılanlar kullanılır. */
export function scoringConfigFromSettings(settings: {
  scoringWeights: unknown;
  extraCriteria?: unknown;
  priorityGrades: number[];
  gradeBonus: number;
  previouslyRejectedBonus: number;
  disagreementThreshold: number;
}): ScoringConfig {
  const parsed = storedWeightsSchema.safeParse(settings.scoringWeights);
  const extraParsed = extraCriteriaSchema.safeParse(settings.extraCriteria ?? []);
  const extra = extraParsed.success ? extraParsed.data : [];
  const valid =
    parsed.success && (["PROGRAMMER", "DESIGNER"] as const).every((c) => validateWeights(parsed.data[c], extraWeightTotal(extra, c)).length === 0);
  return {
    weights: valid ? parsed.data : DEFAULT_SCORING_CONFIG.weights,
    extra: valid ? extra : [],
    gpaMax: DEFAULT_SCORING_CONFIG.gpaMax,
    bonuses: {
      priorityGrades: settings.priorityGrades,
      gradeBonus: settings.gradeBonus,
      previouslyRejectedBonus: settings.previouslyRejectedBonus,
    },
    disagreementThreshold: settings.disagreementThreshold,
  };
}

/** Kayıtlı oyun sözlüğü; yoksa ya da bozuksa varsayılan. */
export function dictionaryFromSettings(value: unknown): KeywordDictionary {
  const parsed = z.object({ strong: z.array(z.string()), weak: z.array(z.string()) }).safeParse(value);
  return parsed.success ? { ...DEFAULT_GAME_DICTIONARY, ...parsed.data } : DEFAULT_GAME_DICTIONARY;
}

/**
 * Önceki yıllarda reddedilmiş mi? Öğrenci numarasıyla geçmiş etkinliklerdeki başvurular aranır
 * (kabul testi 03). Yalnızca bu etkinlikten önceki yıllara bakılır.
 */
export function wasPreviouslyRejected(
  studentNumber: string,
  currentYear: number,
  history: readonly { studentNumber: string; year: number; status: ApplicationStatus }[],
): boolean {
  return history.some((h) => h.studentNumber === studentNumber && h.year < currentYear && h.status === "REJECTED");
}

export type PlannedDecision = "ACCEPT" | "RESERVE" | "REJECT";

export interface PlanInput extends ApplicantScore {
  status: ApplicationStatus;
}

export interface PlanItem {
  applicationId: string;
  category: Category;
  decision: PlannedDecision;
  /** Yedek listedeki sırası. */
  reserveRank: number | null;
}

/**
 * "Sonuçları uygula" planı. Her kategoride puan sırasıyla:
 * - zaten kabul edilmiş/onaylamış adaylar kontenjandan düşülür,
 * - boş kontenjan kadar aday kabul, sonraki "yedek sayısı" kadarı yedek, kalanlar ret.
 * Yalnızca karar bekleyen (SUBMITTED) ve yedekteki (RESERVE) başvurular plana girer;
 * değerlendirilmemiş (puanı olmayan) başvurulara dokunulmaz.
 */
export function planSelection(
  candidates: readonly PlanInput[],
  quotas: Record<Category, { main: number; reserve: number }>,
): PlanItem[] {
  const plan: PlanItem[] = [];
  for (const category of ["PROGRAMMER", "DESIGNER"] as const) {
    const inCategory = candidates.filter((c) => c.category === category);
    const occupied = inCategory.filter((c) => c.status === "ACCEPTED" || c.status === "CONFIRMED").length;
    let seats = Math.max(quotas[category].main - occupied, 0);
    let reserveSlots = quotas[category].reserve;
    let reserveRank = 0;

    const open = inCategory
      .filter((c) => (c.status === "SUBMITTED" || c.status === "RESERVE") && c.reviewCount > 0)
      .sort(compareApplicants);

    for (const c of open) {
      if (seats > 0) {
        plan.push({ applicationId: c.applicationId, category, decision: "ACCEPT", reserveRank: null });
        seats--;
      } else if (reserveSlots > 0) {
        reserveRank++;
        plan.push({ applicationId: c.applicationId, category, decision: "RESERVE", reserveRank });
        reserveSlots--;
      } else {
        plan.push({ applicationId: c.applicationId, category, decision: "REJECT", reserveRank: null });
      }
    }
  }
  return plan;
}

/** Elle verilen karar planla aynı değilse gerekçe zorunludur ve işlem kaydına yazılır. */
export function requiresReason(manual: PlannedDecision, planned: PlannedDecision | undefined): boolean {
  return planned === undefined || manual !== planned;
}

/** Katılım daveti için son tarih (ayarlardaki gün sayısı kadar). */
export function inviteDeadline(from: Date, days: number): Date {
  return new Date(from.getTime() + Math.max(days, 1) * 24 * 60 * 60 * 1000);
}

/** Organizatörün 1–5 rubrik formu. */
export const reviewSchema = z
  .object({
    portfolio: z.coerce.number().int().min(1, "1–5 arası puan verin.").max(5, "1–5 arası puan verin."),
    experience: z.coerce.number().int().min(1, "1–5 arası puan verin.").max(5, "1–5 arası puan verin."),
    tech: z.coerce.number().int().min(1, "1–5 arası puan verin.").max(5, "1–5 arası puan verin."),
    motivation: z.coerce.number().int().min(1, "1–5 arası puan verin.").max(5, "1–5 arası puan verin."),
    githubOverride: z
      .string()
      .trim()
      .default("")
      .transform((v) => (v === "" ? null : Number(v)))
      .refine((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 100), "0–100 arası tam sayı girin."),
    githubOverrideReason: z.string().trim().max(500, "En fazla 500 karakter olabilir.").default(""),
    privateNote: z.string().trim().max(2000, "En fazla 2000 karakter olabilir.").default(""),
  })
  .superRefine((v, ctx) => {
    if (v.githubOverride !== null && v.githubOverrideReason.length < 5) {
      ctx.addIssue({
        code: "custom",
        path: ["githubOverrideReason"],
        message: "GitHub puanını değiştirdiyseniz gerekçesini yazın.",
      });
    }
  });

export type ReviewInput = z.infer<typeof reviewSchema>;

export const extraFieldName = (id: string) => `extra_${id}`;

/** Değerlendirme formundaki eklenen kriter puanları; hepsi 1–5 arası ve zorunlu. */
export function parseExtraScores(extra: readonly ExtraCriterion[], read: (name: string) => string | null) {
  const scores: Record<string, number> = {};
  const errors: Record<string, string[]> = {};
  for (const c of extra) {
    const name = extraFieldName(c.id);
    const value = Number(read(name) ?? "");
    if (Number.isInteger(value) && value >= 1 && value <= 5) scores[c.id] = value;
    else errors[name] = ["1–5 arası puan verin."];
  }
  return { scores, errors };
}

export const MAX_EXTRA_CRITERIA = 10;

/**
 * Puanlama formundaki eklenen kriterler. `ids` mevcut kriterler ve yeni satırın kimliğidir;
 * adı boş bırakılan satır kaydedilmez (mevcut kriter bu şekilde kaldırılır).
 */
export function parseExtraCriteriaForm(ids: readonly string[], read: (name: string) => string | null) {
  const criteria: ExtraCriterion[] = [];
  const errors: Record<string, string[]> = {};
  for (const id of ids) {
    const label = (read(`criterion_${id}_label`) ?? "").trim();
    if (!label) continue;
    if (label.length > 80) errors[`criterion_${id}_label`] = ["En fazla 80 karakter olabilir."];
    const weights = { PROGRAMMER: 0, DESIGNER: 0 };
    for (const category of ["PROGRAMMER", "DESIGNER"] as const) {
      const name = `criterion_${id}_${category}`;
      const value = Number((read(name) || "0").replace(",", "."));
      if (!Number.isFinite(value) || value < 0) errors[name] = ["0 ya da pozitif bir sayı girin."];
      else weights[category] = value;
    }
    criteria.push({ id, label, weights });
  }
  return { criteria: criteria.slice(0, MAX_EXTRA_CRITERIA), errors };
}

/** Ağırlık formu: her kategori için hazır kriterler; eklenenlerle birlikte toplam 100 olmalı. */
export function parseWeightsForm(read: (name: string) => string | null, extra: readonly ExtraCriterion[] = []): {
  weights: ScoringConfig["weights"];
  errors: Record<string, string[]>;
} {
  const errors: Record<string, string[]> = {};
  const weights = { PROGRAMMER: {}, DESIGNER: {} } as ScoringConfig["weights"];
  for (const category of ["PROGRAMMER", "DESIGNER"] as const) {
    for (const key of CRITERIA) {
      const name = `${category}_${key}`;
      const value = Number((read(name) ?? "").replace(",", "."));
      if (!Number.isFinite(value) || value < 0) errors[name] = ["0 ya da pozitif bir sayı girin."];
      weights[category][key] = Number.isFinite(value) ? value : 0;
    }
    const sumErrors = validateWeights(weights[category], extraWeightTotal(extra, category)).filter((e) => e.includes("toplam"));
    if (sumErrors.length > 0) errors[`${category}_total`] = sumErrors;
  }
  return { weights, errors };
}
