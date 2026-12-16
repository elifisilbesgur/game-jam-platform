"use server";

import { redirect } from "next/navigation";
import { deleteSessionCookie, getCurrentSession, sessions } from "@/lib/auth/server";

/** Çıkış: veritabanındaki oturumu siler, çerezi temizler. */
export async function logoutAction(): Promise<void> {
  const current = await getCurrentSession();
  if (current) await sessions.invalidate(current.session.id);
  await deleteSessionCookie();
  redirect("/giris");
}
