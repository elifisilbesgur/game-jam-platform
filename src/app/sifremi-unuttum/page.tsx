import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Şifremi unuttum" };

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <div className="flex flex-col gap-1">
        <Link href="/giris" className="text-sm text-zinc-500 hover:underline">
          ← Giriş
        </Link>
        <h1 className="text-2xl font-semibold">Şifremi unuttum</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          E-posta adresinizi girin; yeni şifre belirlemeniz için bir bağlantı gönderelim.
        </p>
      </div>
      <ForgotPasswordForm />
    </main>
  );
}
