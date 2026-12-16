// Form işlemlerinin (server action) forma döndürdüğü ortak sonuç biçimi.

import { AppError, ValidationError } from "@/lib/errors";

export interface FormState {
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** İşlem başarıyla bittiyse true; form yerine başarı mesajı gösterilir. */
  done?: boolean;
}

/** Servisten gelen hatayı forma gösterilecek biçime çevirir. Beklenmeyen hatanın ayrıntısı gösterilmez. */
export function errorToFormState(err: unknown): FormState {
  if (err instanceof ValidationError) {
    return { message: err.message, fieldErrors: err.fieldErrors };
  }
  if (err instanceof AppError) return { message: err.message };
  console.error(err);
  return { message: "Beklenmeyen bir hata oluştu." };
}
