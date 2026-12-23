import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuditLogList } from "@/components/audit-log";
import { requireUser } from "@/lib/auth/server";
import { canSystem } from "@/lib/authz/permissions";
import { Loading, NoAccess } from "../etkinlikler/ui";

export const metadata: Metadata = { title: "İşlem kayıtları" };

export default function SystemAuditPage({ searchParams }: PageProps<"/yonetim/kayitlar">) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
      <Link href="/panel" className="text-sm text-zinc-500 hover:underline">
        ← Panel
      </Link>
      <h1 className="text-2xl font-semibold">İşlem kayıtları</h1>
      <Suspense fallback={<Loading />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/yonetim/kayitlar">, "searchParams">) {
  const user = await requireUser();
  if (!canSystem({ userId: user.id, isSystemAdmin: user.isSystemAdmin }, "system.audit.view")) return <NoAccess />;
  return <AuditLogList path="/yonetim/kayitlar" query={await searchParams} />;
}
