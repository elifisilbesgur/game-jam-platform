// Hazır başvuru alanlarından hangilerinin zorunlu olacağı etkinliğe göre ayarlanır (saf fonksiyonlar).

import type { ApplicationInput } from "./application.schema";

/** Varsayılanı isteğe bağlı olan alanlar. Ad, numara, transkript gibi alanlar her zaman zorunludur. */
export const OPTIONAL_FIELDS = {
  githubUrl: "GitHub",
  portfolioUrl: "Portfolyo",
  experience: "Önceki deneyim",
  technologies: "Bildiğiniz teknolojiler ve araçlar",
  motivation: "Neden katılmak istiyorsunuz?",
} as const;

export type OptionalField = keyof typeof OPTIONAL_FIELDS;
export const OPTIONAL_FIELD_KEYS = Object.keys(OPTIONAL_FIELDS) as OptionalField[];

/** Etkinlikte zorunlu yapılmış ama boş bırakılmış alanların hataları. */
export function missingRequiredFields(required: readonly string[], input: Pick<ApplicationInput, OptionalField>): Record<string, string[]> {
  return Object.fromEntries(OPTIONAL_FIELD_KEYS.filter((key) => required.includes(key) && !input[key]).map((key) => [key, ["Bu alan zorunlu."]]));
}
