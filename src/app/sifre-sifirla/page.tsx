import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Yeni şifre belirle",
  // Adresteki token başka sitelere "Referer" başlığıyla sızmasın.
  referrer: "no-referrer",
};

export default function ResetPasswordPage({ searchParams }: PageProps<"/sifre-sifirla">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Yeni şifre belirle</h1>
      </div>
      <Suspense fallback={<p className="text-zinc-500">Yükleniyor…</p>}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: PageProps<"/sifre-sifirla">["searchParams"];
}) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length === 0) {
    return (
      <p className="text-sm">
        Bağlantı eksik.{" "}
        <Link href="/sifremi-unuttum" className="font-medium hover:underline">
          Yeni bağlantı isteyin
        </Link>
        .
      </p>
    );
  }
  return <ResetPasswordForm token={token} />;
}
