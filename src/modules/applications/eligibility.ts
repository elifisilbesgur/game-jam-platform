// Başvuru yapılabilir mi? (saf fonksiyon)

import type { ApplicationStatus, EventStatus } from "@/generated/prisma/client";

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  SUBMITTED: "Değerlendiriliyor",
  ACCEPTED: "Kabul edildi — katılım onayınız bekleniyor",
  RESERVE: "Yedek listede",
  REJECTED: "Kabul edilmedi",
  CONFIRMED: "Katılım onaylandı",
  DECLINED: "Katılmayacağınızı bildirdiniz",
  EXPIRED: "Onay süresi doldu",
  WITHDRAWN: "Geri çekildi",
};

export interface EligibilityInput {
  eventStatus: EventStatus;
  applicationPhaseOpen: boolean;
  emailVerified: boolean;
  emailDomainAllowed: boolean;
  /** Gösterilecek biçimde: "@ogr.balikesir.edu.tr". */
  allowedDomains: string;
}

/** Başvuru yapılamıyorsa nedenini, yapılabiliyorsa null döner. */
export function applicationBlocker(input: EligibilityInput): string | null {
  if (input.eventStatus !== "PUBLISHED") return "Bu etkinlik başvuruya açık değil.";
  if (!input.applicationPhaseOpen) return "Başvuru dönemi açık değil.";
  if (!input.emailDomainAllowed) {
    return `Bu etkinliğe yalnızca ${input.allowedDomains} uzantılı öğrenci e-postasıyla başvurulabilir.`;
  }
  if (!input.emailVerified) return "Başvurmadan önce e-posta adresinizi doğrulamalısınız. Panelinizden doğrulama bağlantısı isteyebilirsiniz.";
  return null;
}

/** Öğrencinin kendi başvurusunu geri çekebileceği ya da katılımdan ayrılabileceği durumlar. */
export const WITHDRAWABLE: readonly ApplicationStatus[] = ["SUBMITTED", "RESERVE", "ACCEPTED", "CONFIRMED"];

/** Ayrılma, etkinlik yayındayken ve yarışma bitene kadar mümkündür; sonrasında sonuçlar ve belgeler kesinleşir. */
export function canWithdraw(input: { eventStatus: EventStatus; competitionEndsAt: Date | null; now: Date }): boolean {
  return input.eventStatus === "PUBLISHED" && (!input.competitionEndsAt || input.now < input.competitionEndsAt);
}
