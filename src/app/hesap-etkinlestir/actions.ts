"use server";

import { errorToFormState, parseForm, type FormState } from "@/lib/form-state";
import { activateAccount } from "@/modules/accounts/invite";
import { resetPasswordSchema } from "@/modules/auth/password.schema";

export async function activateAccountAction(_previous: FormState, formData: FormData): Promise<FormState> {
  try {
    const input = parseForm(resetPasswordSchema, formData);
    await activateAccount(input.token, input.newPassword);
  } catch (err) {
    return errorToFormState(err);
  }
  return { done: true, message: "Hesabınız etkinleştirildi. Belirlediğiniz şifreyle giriş yapabilirsiniz." };
}
