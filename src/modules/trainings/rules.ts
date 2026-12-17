// Eğitim ve yoklamanın saf kuralları (birim testli).

import { z } from "zod";
import type { AttendanceStatus } from "@/generated/prisma/client";
import { fromLocalInput } from "@/lib/datetime";

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: "Var",
  LATE: "Geç",
  EXCUSED: "Mazeretli",
  ABSENT: "Mazeretsiz yok",
};

/** QR ile yoklamanın açık olduğu aralık: oturumdan 15 dk önce başlar, bitişten 15 dk sonra kapanır. */
export const QR_OPEN_BEFORE_MS = 15 * 60 * 1000;
export const QR_OPEN_AFTER_MS = 15 * 60 * 1000;

export function isCheckInOpen(session: { startsAt: Date; endsAt: Date }, now: Date): boolean {
  return (
    now.getTime() >= session.startsAt.getTime() - QR_OPEN_BEFORE_MS &&
    now.getTime() <= session.endsAt.getTime() + QR_OPEN_AFTER_MS
  );
}

export interface AttendanceSummary {
  /** Bitmiş oturum sayısı. */
  held: number;
  attended: number;
  excused: number;
  /** 0–1 arası. Mazeretli oturumlar paydadan düşülür. */
  rate: number;
  meetsThreshold: boolean;
  /** Eşiğin üstünde ama 10 puandan az farkla. */
  nearThreshold: boolean;
}

/**
 * Devam oranı: "var" ve "geç" katılım sayılır; mazeretli oturumlar hesaba katılmaz;
 * kaydı olmayan bitmiş oturum "yok" sayılır. Henüz bitmemiş oturumlar dahil edilmez.
 */
export function summarizeAttendance(
  sessions: readonly { id: string; endsAt: Date }[],
  records: readonly { sessionId: string; status: AttendanceStatus }[],
  threshold: number,
  now: Date,
): AttendanceSummary {
  const held = sessions.filter((s) => s.endsAt <= now);
  const statusOf = new Map(records.map((r) => [r.sessionId, r.status]));
  let attended = 0;
  let excused = 0;
  for (const s of held) {
    const status = statusOf.get(s.id);
    if (status === "PRESENT" || status === "LATE") attended++;
    else if (status === "EXCUSED") excused++;
  }
  const counted = held.length - excused;
  const rate = counted > 0 ? attended / counted : 1;
  return {
    held: held.length,
    attended,
    excused,
    rate,
    meetsThreshold: rate >= threshold,
    nearThreshold: rate >= threshold && rate < threshold + 0.1,
  };
}

export const sessionSchema = z
  .object({
    title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı.").max(150, "En fazla 150 karakter olabilir."),
    description: z.string().trim().max(3000, "En fazla 3000 karakter olabilir.").default(""),
    location: z.string().trim().max(200, "En fazla 200 karakter olabilir.").default(""),
    startsAt: z.string().transform((v, ctx) => {
      const d = fromLocalInput(v);
      if (!d) {
        ctx.addIssue({ code: "custom", message: "Başlangıç tarih ve saatini girin." });
        return z.NEVER;
      }
      return d;
    }),
    endsAt: z.string().transform((v, ctx) => {
      const d = fromLocalInput(v);
      if (!d) {
        ctx.addIssue({ code: "custom", message: "Bitiş tarih ve saatini girin." });
        return z.NEVER;
      }
      return d;
    }),
  })
  .superRefine((s, ctx) => {
    if (s.endsAt <= s.startsAt) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Bitiş, başlangıçtan sonra olmalı." });
    }
    if (s.endsAt.getTime() - s.startsAt.getTime() > 12 * 60 * 60 * 1000) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Bir oturum en fazla 12 saat sürebilir." });
    }
  })
  .transform((s) => ({ ...s, plannedMinutes: Math.round((s.endsAt.getTime() - s.startsAt.getTime()) / 60000) }));

export type SessionInput = z.infer<typeof sessionSchema>;

export const ratingSchema = z.object({
  score: z.coerce.number().int().min(1, "1–5 arası puan verin.").max(5, "1–5 arası puan verin."),
  comment: z.string().trim().max(1000, "En fazla 1000 karakter olabilir.").default(""),
});

export const questionSchema = z.object({
  body: z.string().trim().min(5, "Sorunuzu yazın.").max(1000, "En fazla 1000 karakter olabilir."),
});

export const answerSchema = z.object({
  answer: z.string().trim().min(2, "Cevabı yazın.").max(3000, "En fazla 3000 karakter olabilir."),
});

export const materialLinkSchema = z.object({
  title: z.string().trim().min(2, "Başlık girin.").max(150, "En fazla 150 karakter olabilir."),
  url: z
    .string()
    .trim()
    .default("")
    .refine((v) => v === "" || /^https?:\/\/[^\s]+\.[^\s]+/.test(v), "Adres http:// ya da https:// ile başlamalı."),
});

/** Gün başlığı için anahtar (Türkiye saatine göre). */
export function dayKey(date: Date): string {
  return new Date(date.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
