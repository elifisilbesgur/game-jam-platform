// Platformun ana sayfası: öne çıkan etkinlik, etkileşimli piksel stüdyo, hızlı erişim,
// gerçek sayılar ve etkinlik listesi. Sayılar ve bağlantılar veritabanından gelir.

import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { applyHref, calendarHref, type FeaturedRef } from "@/components/site-links";
import { StudioScene, type StudioHotspot } from "@/components/studio/studio-scene";
import { phaseStatusText } from "@/modules/events/featured";
import { currentPhase } from "@/modules/events/phases";
import { getFeaturedEvent, getHomeStats, listPublicEvents } from "@/modules/events/queries";
import { STATUS_LABELS } from "@/modules/events/status";

interface FeaturedView extends FeaturedRef {
  name: string;
  year: number;
  status: string;
  quota: number | null;
}

interface StatsView {
  participants: number;
  teams: number;
  publishedGames: number;
  archivedEvents: number;
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-10 px-4 pb-16 pt-10 sm:px-6">
      <Suspense fallback={<HomeView featured={null} stats={null} />}>
        <HomeData />
      </Suspense>
      <section aria-labelledby="etkinlikler-baslik" className="flex flex-col gap-4">
        <h2 id="etkinlikler-baslik" className="font-display text-2xl font-semibold tracking-tight">
          Etkinlikler
        </h2>
        <Suspense fallback={<p className="text-sm text-zinc-500">Etkinlikler yükleniyor…</p>}>
          <EventList />
        </Suspense>
      </section>
    </main>
  );
}

async function HomeData() {
  // Veriler her istekte okunur; derleme sırasında sabitlenmez.
  await connection();
  const featured = await getFeaturedEvent();
  const now = new Date();
  const stats = await getHomeStats(featured?.id ?? null);
  const view: FeaturedView | null = featured
    ? {
        slug: featured.slug,
        name: featured.name,
        year: featured.year,
        openPhase: currentPhase(featured.phases, now),
        timelineVisible: featured.timelineVisible,
        status: phaseStatusText(featured.phases, now),
        quota: featured.settings ? featured.settings.programmerQuota + featured.settings.designerQuota : null,
      }
    : null;
  return <HomeView featured={view} stats={stats} />;
}

function hotspotsFor(f: FeaturedView | null): StudioHotspot[] {
  const event = (path = "") => (f ? `/etkinlik/${f.slug}${path}` : "/arsiv");
  return [
    { id: "sign", href: event(), label: f ? "Etkinlik Sayfası" : "Etkinlikler", icon: "✨" },
    { id: "lobby", href: applyHref(f), label: "Başvuru Lobisi", icon: "📝", requiresLogin: !f },
    { id: "arcade", href: "/oyunlar", label: "Oyun Vitrini", icon: "🕹️" },
    { id: "jam", href: "/panel", label: "Jam Alanı & Takımlar", icon: "💻", requiresLogin: true },
    { id: "training", href: event("/program"), label: "Eğitim Kampı", icon: "🎓", requiresLogin: Boolean(f) },
    { id: "gallery", href: f ? event("/galeri") : "/arsiv", label: "Galeri & Canlı Duvar", icon: "📸" },
    { id: "planning", href: calendarHref(f), label: "Takvim & Etkinlik Planı", icon: "📅" },
    { id: "archive", href: "/arsiv", label: "Arşiv & Geçmiş Jamler", icon: "📚" },
    { id: "jury", href: f ? event("/sonuclar") : "/arsiv", label: "Jüri, Ödüller & Sertifikalar", icon: "🏆" },
  ];
}

function HomeView({ featured, stats }: { featured: FeaturedView | null; stats: StatsView | null }) {
  const applying = featured?.openPhase === "APPLICATION";
  const hotspots = hotspotsFor(featured);
  const yearSuffix = featured ? ` '${String(featured.year).slice(-2)}` : "";

  return (
    <>
      <section className="flex flex-col items-center gap-4 text-center">
        {featured && (
          <p className="font-pixel inline-flex items-center gap-2 rounded-full border border-violet-400/40 bg-violet-500/10 px-3 py-1 text-xs text-violet-700 dark:text-violet-200">
            <span className="size-1.5 rounded-full bg-emerald-500 motion-safe:animate-pulse" aria-hidden />
            {featured.name} · {featured.status}
          </p>
        )}
        <h1 className="font-display text-4xl font-semibold tracking-tight text-balance text-zinc-900 sm:text-5xl lg:text-6xl dark:text-white">
          BAÜN Game Jam &amp; Geliştirme Kampı{yearSuffix}
        </h1>
        <p className="max-w-2xl text-pretty text-zinc-600 sm:text-lg dark:text-zinc-300">
          Balıkesir Üniversitesi oyun geliştirme topluluğunun ortak üretim alanı. Fikrini koda dök, takımını kur,
          oyununu yayınla. Stüdyoyu keşfet ya da yukarıdaki menüyü kullan.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <Link
            href={applyHref(featured)}
            className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_-6px_rgba(124,108,240,0.9)] transition-colors hover:bg-violet-500"
          >
            {applying ? `Hemen Başvur${featured?.quota ? ` (Kontenjan: ${featured.quota})` : ""}` : featured ? "Etkinliğe Git" : "Paneline Git"}
          </Link>
          <Link
            href={calendarHref(featured)}
            className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white/50 px-5 py-2.5 text-sm font-semibold text-zinc-800 transition-colors hover:border-zinc-400 dark:border-white/15 dark:bg-white/5 dark:text-zinc-100 dark:hover:border-white/30"
          >
            <svg viewBox="0 0 16 16" className="size-4" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="2" y="3" width="12" height="11" rx="1.5" />
              <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
            </svg>
            {featured ? "Etkinlik Takvimini İncele" : "Arşive Göz At"}
          </Link>
        </div>
      </section>

      <StudioScene
        hotspots={hotspots}
        caption="Stüdyodaki etkileşimli alanlara tıklayarak ilgili modüllere gidebilirsin."
      />

      <nav
        aria-label="Hızlı erişim"
        className="mx-auto -mt-4 grid w-full grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-white/60 p-2 text-sm sm:flex sm:w-auto sm:max-w-full sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-1 sm:px-3 dark:border-white/10 dark:bg-white/5"
      >
        <span className="col-span-2 px-1 text-zinc-500 sm:col-span-1 dark:text-zinc-400">Hızlı erişim:</span>
        {hotspots.map((h, i) => (
          <span key={h.id} className="flex items-center">
            {i > 0 && (
              <span aria-hidden className="hidden px-0.5 text-zinc-400 sm:inline">
                •
              </span>
            )}
            <Link
              href={h.href}
              className="w-full rounded-md px-2 py-1.5 font-medium text-zinc-800 hover:bg-violet-500/10 hover:text-violet-700 sm:w-auto sm:py-0.5 dark:text-zinc-100 dark:hover:text-violet-200"
            >
              <span aria-hidden className="mr-1.5 sm:hidden">
                {h.icon}
              </span>
              {h.label}
            </Link>
          </span>
        ))}
      </nav>

      {stats && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label={featured ? `${featured.name} katılımcısı` : "Onaylı katılımcı"} value={stats.participants} />
          <Stat label="Kurulan takım" value={stats.teams} />
          <Stat label="Yayınlanan oyun" value={stats.publishedGames} />
          <Stat label="Arşivdeki etkinlik" value={stats.archivedEvents} />
        </dl>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-zinc-200 bg-white/60 px-4 py-3 dark:border-white/10 dark:bg-white/5">
      <dt className="text-xs text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="text-3xl font-semibold text-zinc-900 tabular-nums dark:text-white">{value.toLocaleString("tr-TR")}</dd>
    </div>
  );
}

async function EventList() {
  await connection();
  const events = await listPublicEvents();
  if (events.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-white/15 dark:text-zinc-400">
        Şu an yayında bir etkinlik yok.
      </p>
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((e) => (
        <li key={e.slug}>
          <Link
            href={e.status === "ARCHIVED" ? `/arsiv/${e.slug}` : `/etkinlik/${e.slug}`}
            className="flex h-full flex-col gap-2 rounded-xl border border-zinc-200 bg-white/60 p-4 transition-colors hover:border-violet-400/60 dark:border-white/10 dark:bg-white/5 dark:hover:border-violet-400/50"
          >
            <span className="flex items-center justify-between gap-3">
              <span className="font-pixel text-xs text-zinc-500 dark:text-zinc-400">{e.year}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  e.status === "ARCHIVED"
                    ? "bg-zinc-200 text-zinc-700 dark:bg-white/10 dark:text-zinc-300"
                    : "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200"
                }`}
              >
                {STATUS_LABELS[e.status]}
              </span>
            </span>
            <span className="font-display text-lg font-semibold leading-snug">{e.name}</span>
            {e.description && <span className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{e.description}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
