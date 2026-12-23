import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, SubmitButton } from "@/components/form";
import { INVALID_LINK } from "@/modules/applications/applicant-access";
import { openApplicationAction } from "./actions";

export const metadata: Metadata = { title: "Başvurumu aç", referrer: "no-referrer" };

export default function ApplicationLinkPage({ searchParams }: PageProps<"/basvuru-takip">) {
  return (
    <AuthShell>
      <h1 className="text-2xl font-semibold">Başvurum</h1>
      <Suspense fallback={<p className="text-sm text-zinc-500">Yükleniyor…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/basvuru-takip">["searchParams"] }) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !token) return <p className="text-sm">{INVALID_LINK}</p>;
  return (
    <ActionForm action={openApplicationAction.bind(null, token)}>
      <p className="text-sm">Başvurunuzun durumunu görmek ya da bilgilerinizi güncellemek için düğmeye basın.</p>
      <SubmitButton pendingText="Açılıyor…">Başvurumu aç</SubmitButton>
    </ActionForm>
  );
}
