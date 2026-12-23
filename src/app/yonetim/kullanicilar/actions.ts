"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/server";
import { canSystem } from "@/lib/authz/permissions";
import { ForbiddenError } from "@/lib/errors";
import { appUrl } from "@/lib/app-url";
import { errorToFormState, parseForm, type FormState } from "@/lib/form-state";
import { flushEmailsAfterResponse } from "@/lib/mail/dispatch";
import { createUserByAdmin, createUserSchema, resendActivation } from "@/modules/accounts/invite";
import { setUserActive } from "@/modules/accounts/profile";

async function requireUserManager() {
  const user = await requireUser();
  if (!canSystem({ userId: user.id, isSystemAdmin: user.isSystemAdmin }, "system.users.manage")) throw new ForbiddenError();
  return user;
}

export async function createUserAction(_previous: FormState, formData: FormData): Promise<FormState> {
  let email: string;
  try {
    const user = await requireUserManager();
    const input = parseForm(createUserSchema, formData);
    await createUserByAdmin(user.id, input, appUrl());
    email = input.email;
  } catch (err) {
    return errorToFormState(err);
  }
  flushEmailsAfterResponse();
  revalidatePath("/yonetim/kullanicilar");
  return { done: true, message: `Hesap açıldı. Etkinleştirme bağlantısı ${email} adresine gönderiliyor.` };
}

export async function resendActivationAction(targetId: string): Promise<FormState> {
  try {
    const user = await requireUserManager();
    await resendActivation(user.id, targetId, appUrl());
  } catch (err) {
    return errorToFormState(err);
  }
  flushEmailsAfterResponse();
  return { done: true, message: "Yeni bağlantı gönderiliyor; eskisi geçersiz." };
}

export async function setUserActiveAction(targetId: string, active: boolean): Promise<FormState> {
  try {
    const user = await requireUserManager();
    await setUserActive(user.id, targetId, active);
  } catch (err) {
    return errorToFormState(err);
  }
  revalidatePath("/yonetim/kullanicilar");
  return { done: true, message: active ? "Hesap yeniden etkinleştirildi." : "Hesap pasifleştirildi; açık oturumları kapatıldı." };
}
