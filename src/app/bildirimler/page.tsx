import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm, SubmitButton } from "@/components/form";
import { getCurrentSession } from "@/lib/auth/server";
import { formatDateTime } from "@/lib/datetime";
import { listNotifications } from "@/modules/notify/service";
import { markReadAction } from "./actions";

export const metadata: Metadata = { title: "Bildirimler" };

export default function NotificationsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <h1 className="text-2xl font-semibold">Bildirimler</h1>
      <Suspense fallback={<p className="text-sm text-zinc-500">Yükleniyor…</p>}>
        <Content />
      </Suspense>
    </main>
  );
}

async function Content() {
  const session = await getCurrentSession();
  if (!session) redirect("/giris");
  const items = await listNotifications(session.user.id);
  const unread = items.filter((n) => !n.readAt).length;
  if (items.length === 0) return <p className="text-sm text-zinc-500">Bildiriminiz yok.</p>;
  return (
    <>
      {unread > 0 && (
        <ActionForm action={markReadAction.bind(null, null)}>
          <SubmitButton variant="secondary" pendingText="İşaretleniyor…">
            Tümünü okundu yap ({unread})
          </SubmitButton>
        </ActionForm>
      )}
      <ul className="flex flex-col divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {items.map((n) => (
          <li key={n.id} className={`flex flex-col gap-1 px-4 py-3 text-sm ${n.readAt ? "" : "bg-sky-50 dark:bg-sky-950/30"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-medium">
                {!n.readAt && <span className="sr-only">Okunmamış: </span>}
                {n.link ? (
                  <Link href={n.link} className="hover:underline">
                    {n.title}
                  </Link>
                ) : (
                  n.title
                )}
              </span>
              <span className="text-xs text-zinc-500">
                {n.event?.name ? `${n.event.name} · ` : ""}
                {formatDateTime(n.createdAt)}
              </span>
            </div>
            {n.body && <p className="whitespace-pre-line text-zinc-700 dark:text-zinc-300">{n.body}</p>}
            {!n.readAt && (
              <ActionForm action={markReadAction.bind(null, n.id)}>
                <SubmitButton variant="secondary">Okundu</SubmitButton>
              </ActionForm>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
