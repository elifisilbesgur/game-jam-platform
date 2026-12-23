"use server";

import { redirect } from "next/navigation";
import { setApplicantCookie } from "@/lib/auth/applicant";
import { errorToFormState, type FormState } from "@/lib/form-state";
import { openLink } from "@/modules/applications/applicant-access";

export async function openApplicationAction(token: string): Promise<FormState> {
  let slug: string;
  try {
    const access = await openLink(token);
    await setApplicantCookie(access.token, access.expiresAt);
    slug = access.slug;
  } catch (err) {
    return errorToFormState(err);
  }
  redirect(`/etkinlik/${slug}/basvuru`);
}
