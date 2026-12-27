"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { appUrl } from "@/lib/app-url";
import { clearApplicantCookie, getApplicant, setApplicantCookie } from "@/lib/auth/applicant";
import { ForbiddenError } from "@/lib/errors";
import { errorToFormState, parseForm, type FormState } from "@/lib/form-state";
import { getClientIp } from "@/lib/http/client-ip";
import { flushEmailsAfterResponse } from "@/lib/mail/dispatch";
import { restorePartedFiles } from "@/lib/storage/parts";
import { applicationSchema } from "@/modules/applications/application.schema";
import {
  applicantCodeSchema,
  applicantEmailSchema,
  CODE_TTL_MINUTES,
  endApplicantSession,
  requestCode,
  verifyCode,
} from "@/modules/applications/applicant-access";
import { githubUsernameOf, refreshGithubAfterResponse } from "@/modules/applications/evaluation";
import { submitApplication } from "@/modules/applications/service";
import { withdrawOwnApplication } from "@/modules/applications/withdraw";

async function requireApplicant(eventId: string) {
  const applicant = await getApplicant(eventId);
  if (!applicant) throw new ForbiddenError("Oturumunuzun süresi doldu. Sayfayı yenileyip e-postanızı yeniden doğrulayın.");
  return applicant;
}

export async function requestCodeAction(eventId: string, _p: FormState, formData: FormData): Promise<FormState> {
  try {
    const { email } = parseForm(applicantEmailSchema, formData);
    await requestCode(eventId, email, getClientIp(await headers()));
  } catch (err) {
    return errorToFormState(err);
  }
  flushEmailsAfterResponse();
  return { done: true, message: `Kod e-postanıza gönderildi. ${CODE_TTL_MINUTES} dakika geçerlidir. Gelmezse gereksiz (spam) klasörüne de bakın.` };
}

export async function verifyCodeAction(eventId: string, _p: FormState, formData: FormData): Promise<FormState> {
  try {
    const { email, code } = parseForm(applicantCodeSchema, formData);
    const access = await verifyCode(eventId, email, code);
    await setApplicantCookie(access.token, access.expiresAt);
  } catch (err) {
    return errorToFormState(err);
  }
  revalidatePath("/", "layout");
  return { done: true };
}

/** Ortak bilgisayarda başvuru sayfasını kapatma. */
export async function leaveApplicationAction(): Promise<void> {
  const token = await clearApplicantCookie();
  if (token) await endApplicantSession(token);
  revalidatePath("/", "layout");
}

export async function submitApplicationAction(eventId: string, _p: FormState, formData: FormData): Promise<FormState> {
  let created = false;
  let githubUser: string | null = null;
  try {
    const applicant = await requireApplicant(eventId);
    await restorePartedFiles(formData);
    const input = parseForm(applicationSchema, formData);
    ({ created } = await submitApplication({ applicant, eventId, input, formData, appUrl: appUrl() }));
    githubUser = githubUsernameOf(input.githubUrl);
  } catch (err) {
    return errorToFormState(err);
  }
  flushEmailsAfterResponse();
  // GitHub özeti başvuruyu bekletmeden arka planda çekilir.
  if (githubUser) refreshGithubAfterResponse([githubUser], eventId);
  revalidatePath("/", "layout");
  return {
    done: true,
    message: created
      ? "Başvurunuz alındı. Onay e-postası gönderildi; durumunu o e-postadaki bağlantıdan ya da bu sayfadan takip edebilirsiniz."
      : "Başvurunuz güncellendi.",
  };
}

export async function withdrawApplicationAction(eventId: string, _p: FormState, formData: FormData): Promise<FormState> {
  if (formData.get("confirm") !== "on") return { fieldErrors: { confirm: ["Devam etmek için kutuyu işaretleyin."] } };
  try {
    await withdrawOwnApplication(await requireApplicant(eventId), eventId, appUrl());
  } catch (err) {
    return errorToFormState(err);
  }
  flushEmailsAfterResponse();
  revalidatePath("/", "layout");
  return { done: true, message: "İşleminiz tamamlandı; yeriniz boşaltıldı." };
}
