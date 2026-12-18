import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { fileUrl } from "@/lib/storage/files";
import { archiveYears, listArchivedEvents } from "@/modules/archive/queries";

export const metadata: Metadata = { title: "Etkinlik arşivi" };

export default function ArchivePage({ searchParams }: PageProps<"/arsiv">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
      <h1 className="text-2xl font-semibold">Etkinlik arşivi</h1>
      <Suspense fallback={<p className="text-sm text-zinc-500">Yükleniyor…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 80) : "";
  const yearText = typeof query.yil === "string" ? query.yil : "";
  const year = /^\d{4}$/.test(yearText) ? Number(yearText) : undefined;
  const [years, events] = await Promise.all([archiveYears(), listArchivedEvents({ year, q: q || undefined })]);

  return (
    <>
      <form method="get" className="flex flex-wrap items-end gap-3" role="search">
        <div className="flex flex-col gap-1">
          <label htmlFor="q" className="text-sm font-medium">
            Ara
          </label>
          <input id="q" name="q" defaultValue={q} className="rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="yil" className="text-sm font-medium">
            Yıl
          </label>
          <select id="yil" name="yil" defaultValue={year ? String(year) : ""} className="rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900">
            <option value="">Tümü</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">
          Filtrele
        </button>
      </form>
      {events.length === 0 ? (
        <p className="text-sm text-zinc-500">Arşivde eşleşen etkinlik yok.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {events.map((e) => (
            <li key={e.slug} className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
              <Link href={`/arsiv/${e.slug}`} className="block hover:opacity-90">
                {e.activeTheme?.coverFileId ? (
                  // eslint-disable-next-line @next/next/no-img-element -- herkese açık kapak görseli
                  <img src={fileUrl(e.activeTheme.coverFileId)} alt="" className="aspect-[3/1] w-full object-cover" />
                ) : (
                  <div className="aspect-[3/1]" style={{ backgroundColor: e.activeTheme?.primaryColor ?? "#18181B" }} />
                )}
                <div className="p-3">
                  <p className="font-medium">
                    {e.name} <span className="text-zinc-500">({e.year})</span>
                  </p>
                  {e.description && <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{e.description}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
