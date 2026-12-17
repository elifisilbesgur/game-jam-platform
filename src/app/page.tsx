import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listPublicEvents } from "@/modules/events/queries";
import { STATUS_LABELS } from "@/modules/events/status";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Game Jam Platformu</h1>
        <p className="max-w-prose text-zinc-600 dark:text-zinc-400">
          Oyun geliştirme kampına başvuru, eğitim süreci, takım kurulumu, oyun teslimi ve jüri
          değerlendirmesi tek yerden yönetilir.
        </p>
        <div className="flex gap-3">
          <Link
            href="/giris"
            className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            Giriş yap
          </Link>
          <Link
            href="/panel"
            className="rounded-md border border-zinc-300 px-4 py-2 font-medium dark:border-zinc-700"
          >
            Panelim
          </Link>
          <Link
            href="/oyunlar"
            className="rounded-md border border-zinc-300 px-4 py-2 font-medium dark:border-zinc-700"
          >
            Oyunlar
          </Link>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Etkinlikler</h2>
        <Suspense fallback={<p className="text-sm text-zinc-500">Yükleniyor…</p>}>
          <EventList />
        </Suspense>
      </section>
    </main>
  );
}

async function EventList() {
  // Liste her istekte veritabanından okunur (derleme sırasında sabitlenmez).
  await connection();
  const events = await listPublicEvents();
  if (events.length === 0) {
    return <p className="text-sm text-zinc-600 dark:text-zinc-400">Şu an yayında bir etkinlik yok.</p>;
  }
  return (
    <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
      {events.map((e) => (
        <li key={e.slug}>
          <Link
            href={`/etkinlik/${e.slug}`}
            className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-900"
          >
            <div>
              <p className="font-medium">{e.name}</p>
              <p className="line-clamp-1 text-sm text-zinc-500">{e.description}</p>
            </div>
            <span className="shrink-0 text-xs text-zinc-500">
              {e.year} · {STATUS_LABELS[e.status]}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
