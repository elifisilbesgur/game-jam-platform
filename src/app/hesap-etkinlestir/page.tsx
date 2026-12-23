import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { ActivateForm } from "./activate-form";

export const metadata: Metadata = {
  title: "Hesabı etkinleştir",
  // Adresteki token başka sitelere "Referer" başlığıyla sızmasın.
  referrer: "no-referrer",
};

export default function ActivatePage({ searchParams }: PageProps<"/hesap-etkinlestir">) {
  return (
    <AuthShell>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Hesabınızı etkinleştirin</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Şifrenizi belirleyin; ardından giriş yapabilirsiniz.</p>
      </div>
      <Suspense fallback={<p className="text-zinc-500">Yükleniyor…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/hesap-etkinlestir">["searchParams"] }) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length === 0) {
    return (
      <p className="text-sm">
        Bağlantı eksik. E-postanızdaki bağlantıyı açın ya da{" "}
        <Link href="/giris" className="font-medium underline">
          giriş yapın
        </Link>
        .
      </p>
    );
  }
  return <ActivateForm token={token} />;
}
