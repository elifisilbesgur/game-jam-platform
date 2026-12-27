// Başvuru sahibini bulma: hesabıyla girmiş öğrenci ya da e-postasını kodla kanıtlamış, hesabı olmayan öğrenci.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findApplicantSession, hasLiveApplicantSession, type Applicant } from "@/modules/applications/applicant-access";
import { getCurrentSession } from "./server";

const APPLICANT_COOKIE = "gj_basvuru";
const options = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" } as const;

export async function setApplicantCookie(token: string, expires: Date): Promise<void> {
  (await cookies()).set(APPLICANT_COOKIE, token, { ...options, expires });
}

/** Çerezi siler ve sunucudaki kaydın da silinebilmesi için değerini döndürür. */
export async function clearApplicantCookie(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(APPLICANT_COOKIE)?.value ?? null;
  store.set(APPLICANT_COOKIE, "", { ...options, maxAge: 0 });
  return token;
}

/** Hesabı olmayan başvuru sahibinin, hangi etkinlik için olursa olsun geçerli bir erişimi var mı? */
export async function hasApplicantAccess(): Promise<boolean> {
  const token = (await cookies()).get(APPLICANT_COOKIE)?.value;
  return token ? hasLiveApplicantSession(token) : false;
}

export async function getApplicant(eventId: string): Promise<Applicant | null> {
  const session = await getCurrentSession();
  if (session) {
    if (session.user.mustChangePassword) redirect("/sifre-degistir");
    return { userId: session.user.id, email: session.user.email };
  }
  const token = (await cookies()).get(APPLICANT_COOKIE)?.value;
  const email = token ? await findApplicantSession(eventId, token) : null;
  return email ? { userId: null, email } : null;
}
