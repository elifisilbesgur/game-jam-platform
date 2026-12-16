import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { logoutAction } from "./actions";

export const metadata: Metadata = { title: "Panel" };

const ROLE_LABELS: Record<string, string> = {
  ORGANIZER: "Organizatör",
  INSTRUCTOR: "Eğitmen",
  ASSISTANT_INSTRUCTOR: "Yardımcı eğitmen",
  JURY: "Jüri",
  PARTICIPANT: "Katılımcı",
  APPLICANT: "Başvuru sahibi",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Taslak",
  PUBLISHED: "Yayında",
  ARCHIVED: "Arşiv",
};

export default function PanelPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
      <Suspense fallback={<p className="text-zinc-500">Yükleniyor…</p>}>
        <PanelContent />
      </Suspense>
    </main>
  );
}

async function PanelContent() {
  const user = await requireUser();
  const roles = await prisma.eventRoleAssignment.findMany({
    where: { userId: user.id },
    include: { event: { select: { name: true, status: true, year: true, slug: true } } },
    orderBy: [{ event: { year: "desc" } }, { role: "asc" }],
  });

  return (
    <>
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Merhaba, {user.name}</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{user.email}</p>
          {user.isSystemAdmin && (
            <p className="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
              Sistem yöneticisi
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/sifre-degistir"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Şifre değiştir
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Çıkış yap
            </button>
          </form>
        </div>
      </header>


      {(user.isSystemAdmin || roles.some((r) => r.role === "ORGANIZER")) && (
        <Link
          href="/yonetim/etkinlikler"
          className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          Etkinlik yönetimi →
        </Link>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Etkinliklerdeki rolleriniz</h2>
        {roles.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Henüz bir etkinlikte rolünüz yok.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {roles.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <Link href={`/etkinlik/${r.event.slug}`} className="font-medium hover:underline">
                    {r.event.name}
                  </Link>
                  <p className="text-xs text-zinc-500">{STATUS_LABELS[r.event.status] ?? r.event.status}</p>
                </div>
                <span className="rounded bg-zinc-100 px-2 py-0.5 text-sm dark:bg-zinc-800">
                  {ROLE_LABELS[r.role] ?? r.role}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
