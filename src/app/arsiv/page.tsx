import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RoomBackdrop } from "@/components/rooms/room-backdrop";
import { fileUrl } from "@/lib/storage/files";
import { archiveYears, listArchivedEvents } from "@/modules/archive/queries";

export const metadata: Metadata = { title: "Etkinlik arşivi" };

// Ana sayfadaki stüdyonun asma katındaki arşiv kütüphanesinin içi: arka planda hareketli piksel oda,
// önde cam paneller. Arka plan yalnızca süstür; bütün içerik ve gezinme önündeki katmandadır.

const glass =
  "rounded-2xl border border-zinc-200/80 bg-white/75 shadow-[0_20px_60px_-30px_rgba(20,20,40,0.5)] backdrop-blur-md dark:border-white/10 dark:bg-zinc-950/60";

export default function ArchivePage({ searchParams }: PageProps<"/arsiv">) {
  return (
    <>
      <RoomBackdrop room="archive" />
      <main className="room-content mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
        <header className={`${glass} flex w-fit max-w-full flex-col gap-2 px-5 py-4`}>
          <p className="font-pixel inline-flex w-fit items-center gap-2 rounded-full border border-lime-500/40 bg-lime-300/15 px-3 py-1 text-xs text-lime-800 dark:border-lime-300/30 dark:text-lime-200">
            <span aria-hidden className="size-1.5 rounded-full bg-lime-500 dark:bg-lime-300" />
            Asma kat · Arşiv kütüphanesi
          </p>
          <h1 className="font-display text-4xl font-semibold uppercase leading-none tracking-wide text-zinc-900 sm:text-5xl dark:text-white">
            Etkinlik <span className="text-lime-700 dark:text-lime-300">arşivi</span>
          </h1>
          <p className="max-w-xl text-zinc-700 dark:text-zinc-300">
            Tamamlanan her etkinlik kendi temasıyla burada saklanır: oyunlar, kazananlar, fotoğraflar ve istatistikler.
          </p>
        </header>
        <Suspense fallback={<p className={`${glass} px-5 py-4 text-sm text-zinc-500`}>Raflar taranıyor…</p>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 80) : "";
  const yearText = typeof query.yil === "string" ? query.yil : "";
  const year = /^\d{4}$/.test(yearText) ? Number(yearText) : undefined;
  const [years, events] = await Promise.all([archiveYears(), listArchivedEvents({ year, q: q || undefined })]);

  const field =
    "rounded-lg border border-zinc-300 bg-white/80 px-3 py-2 text-sm text-zinc-900 dark:border-white/15 dark:bg-zinc-900/70 dark:text-zinc-100";

  return (
    <>
      <form method="get" role="search" className={`${glass} flex flex-wrap items-end gap-3 p-4`}>
        <div className="flex min-w-48 flex-1 flex-col gap-1">
          <label htmlFor="q" className="text-sm font-medium">
            Ara
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Etkinlik adı ya da açıklama" className={field} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="yil" className="text-sm font-medium">
            Yıl
          </label>
          <select id="yil" name="yil" defaultValue={year ? String(year) : ""} className={field}>
            <option value="">Tümü</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-lime-300 px-5 py-2 text-sm font-semibold text-zinc-950 shadow-[0_0_22px_-8px_rgba(198,241,53,0.9)] transition-colors hover:bg-lime-200"
        >
          Rafta ara
        </button>
      </form>

      {events.length === 0 ? (
        <p className={`${glass} px-5 py-8 text-center text-sm text-zinc-600 dark:text-zinc-400`}>
          Bu raflarda eşleşen etkinlik yok. Başka bir yıl ya da kelime deneyin.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {events.map((e) => {
            const color = e.activeTheme?.primaryColor ?? "#7c6cf0";
            return (
              <li key={e.slug}>
                <Link
                  href={`/arsiv/${e.slug}`}
                  className={`${glass} group flex h-full overflow-hidden transition-transform duration-200 hover:-translate-y-1 focus-visible:-translate-y-1`}
                >
                  {/* Rafa dizilmiş bir kitap sırtı gibi: etkinliğin kendi tema rengi. */}
                  <span aria-hidden className="relative w-5 shrink-0" style={{ backgroundColor: color }}>
                    <span className="absolute inset-x-0 top-3 h-1 bg-white/40" />
                    <span className="absolute inset-x-0 bottom-3 h-1 bg-black/20" />
                  </span>
                  <span className="flex flex-1 flex-col">
                    {e.activeTheme?.coverFileId ? (
                      // eslint-disable-next-line @next/next/no-img-element -- herkese açık kapak görseli
                      <img src={fileUrl(e.activeTheme.coverFileId)} alt="" className="aspect-[3/1] w-full object-cover" />
                    ) : (
                      <span
                        aria-hidden
                        className="flex aspect-[3/1] items-end p-3"
                        style={{ background: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color} 45%, #11122a))` }}
                      >
                        <span className="font-display text-4xl font-semibold text-white/90 drop-shadow">{e.year}</span>
                      </span>
                    )}
                    <span className="flex flex-1 flex-col gap-1 p-4">
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-display text-xl font-semibold uppercase tracking-wide">{e.name}</span>
                        <span className="rounded bg-zinc-900/5 px-2 py-0.5 text-xs font-medium tabular-nums text-zinc-600 dark:bg-white/10 dark:text-zinc-300">{e.year}</span>
                      </span>
                      {e.location && <span className="text-xs text-zinc-500">{e.location}</span>}
                      {e.description && <span className="line-clamp-2 text-sm text-zinc-700 dark:text-zinc-300">{e.description}</span>}
                      <span className="mt-auto pt-2 text-sm font-medium text-lime-800 group-hover:underline dark:text-lime-300">
                        Arşiv sayfasını aç →
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
