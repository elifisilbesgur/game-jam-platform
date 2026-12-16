import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Giriş yap" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <div className="flex flex-col gap-1">
        <Link href="/" className="text-sm text-zinc-500 hover:underline">
          ← Ana sayfa
        </Link>
        <h1 className="text-2xl font-semibold">Giriş yap</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Hesabınız organizasyon ekibi tarafından oluşturulur.
        </p>
      </div>
      <LoginForm />
      <Link href="/sifremi-unuttum" className="text-sm text-zinc-600 hover:underline dark:text-zinc-400">
        Şifremi unuttum
      </Link>
    </main>
  );
}
