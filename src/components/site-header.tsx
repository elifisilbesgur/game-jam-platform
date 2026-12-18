// Üst menü. Öne çıkan etkinliğin bağlantıları ve geri sayımı veritabanından gelir;
// giriş yapan kullanıcı okunmamış bildirim sayısını görür.
// Dar ekranlarda menü, JavaScript gerektirmeyen bir <details> açılır listesine dönüşür.

import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCurrentSession } from "@/lib/auth/server";
import { countdownTarget } from "@/modules/events/featured";
import { currentPhase } from "@/modules/events/phases";
import { getFeaturedEvent } from "@/modules/events/queries";
import { unreadCount } from "@/modules/notify/service";
import { BrandMark } from "./brand-mark";
import { CountdownPill } from "./countdown-pill";
import { mainNav, type NavLink } from "./site-links";
import { ThemeToggle } from "./theme-toggle";

const navLink =
  "whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-medium uppercase tracking-wide text-zinc-600 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/5 dark:hover:text-white";

const STATIC_NAV: NavLink[] = mainNav(null);

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-[color-mix(in_oklab,var(--background)_82%,transparent)] backdrop-blur-md dark:border-white/10">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 rounded-md" aria-label="BAÜN Game Jam ana sayfa">
          <BrandMark className="h-8 w-10" />
          <span className="hidden flex-col leading-none min-[420px]:flex">
            <span className="font-display text-xl font-semibold uppercase leading-none tracking-wide text-zinc-900 dark:text-white">BAÜN Game Jam</span>
            <span className="mt-0.5 hidden text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500 sm:block dark:text-zinc-400">
              Balıkesir Üniversitesi<span className="hidden 2xl:inline"> · Oyun Geliştirme Kampı ve Yönetim Platformu</span>
            </span>
          </span>
        </Link>

        <Suspense fallback={<DesktopNav links={STATIC_NAV} />}>
          <FeaturedNav />
        </Suspense>

        <div className="ml-auto flex items-center gap-2">
          <Suspense fallback={null}>
            <HeaderCountdown />
          </Suspense>
          <ThemeToggle />
          <Suspense fallback={<SignInLink />}>
            <UserLinks />
          </Suspense>
          <Suspense fallback={<MobileNav links={STATIC_NAV} />}>
            <FeaturedMobileNav />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function featuredLinks(): Promise<NavLink[]> {
  await connection();
  const featured = await getFeaturedEvent();
  if (!featured) return STATIC_NAV;
  return mainNav({
    slug: featured.slug,
    openPhase: currentPhase(featured.phases, new Date()),
    timelineVisible: featured.timelineVisible,
  });
}

async function FeaturedNav() {
  return <DesktopNav links={await featuredLinks()} />;
}

async function FeaturedMobileNav() {
  return <MobileNav links={await featuredLinks()} />;
}

function DesktopNav({ links }: { links: NavLink[] }) {
  return (
    <nav aria-label="Ana menü" className="ml-2 hidden items-center xl:flex">
      {links.map((l) => (
        <Link key={l.href} href={l.href} className={navLink}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

function MobileNav({ links }: { links: NavLink[] }) {
  return (
    <details className="group relative xl:hidden">
      <summary
        className="flex size-9 cursor-pointer list-none items-center justify-center rounded-md border border-zinc-300 text-zinc-700 dark:border-white/10 dark:text-zinc-200 [&::-webkit-details-marker]:hidden"
        aria-label="Menüyü aç"
      >
        <svg viewBox="0 0 16 16" className="size-4" aria-hidden fill="currentColor">
          <rect x="2" y="3" width="12" height="2" />
          <rect x="2" y="7" width="12" height="2" />
          <rect x="2" y="11" width="12" height="2" />
        </svg>
      </summary>
      <nav
        aria-label="Ana menü"
        className="absolute right-0 top-11 flex w-60 flex-col gap-0.5 rounded-lg border border-zinc-200 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-zinc-900"
      >
        {links.map((l) => (
          <Link key={l.href} href={l.href} className={navLink}>
            {l.label}
          </Link>
        ))}
      </nav>
    </details>
  );
}

async function HeaderCountdown() {
  await connection();
  const featured = await getFeaturedEvent();
  if (!featured) return null;
  const now = new Date();
  const target = countdownTarget(featured.phases, now);
  if (!target) return null;
  return (
    <div className="hidden xl:block">
      <CountdownPill
        target={target.at.toISOString()}
        label={`${featured.name} · ${target.label}`}
        initialRemainingMs={target.at.getTime() - now.getTime()}
      />
    </div>
  );
}

function SignInLink() {
  return (
    <Link
      href="/giris"
      className="whitespace-nowrap rounded-md border border-violet-400/60 bg-violet-500/15 px-3 py-1.5 text-sm font-semibold text-violet-700 shadow-[0_0_18px_-6px_rgba(124,108,240,0.8)] transition-colors hover:bg-violet-500/25 dark:text-violet-100"
    >
      Giriş Yap<span className="hidden sm:inline"> / Kaydol</span>
    </Link>
  );
}

async function UserLinks() {
  const session = await getCurrentSession();
  if (!session) return <SignInLink />;
  const unread = await unreadCount(session.user.id);
  return (
    <>
      <Link
        href="/bildirimler"
        className="relative flex size-9 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-white/5"
        aria-label={`Bildirimler, ${unread} okunmamış`}
      >
        <svg viewBox="0 0 16 16" className="size-4" aria-hidden fill="currentColor">
          <path d="M8 1.5a4 4 0 0 0-4 4v2.7L2.6 11h10.8L12 8.2V5.5a4 4 0 0 0-4-4ZM6.3 12.5a1.8 1.8 0 0 0 3.4 0Z" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 rounded-full bg-rose-600 px-1.5 text-[10px] font-semibold leading-4 text-white" aria-hidden>
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Link>
      <Link href="/belgelerim" className={`${navLink} hidden sm:block`}>
        Belgelerim
      </Link>
      <Link
        href="/panel"
        className="max-w-40 truncate rounded-md border border-violet-400/60 bg-violet-500/15 px-3 py-1.5 text-sm font-semibold text-violet-700 hover:bg-violet-500/25 dark:text-violet-100"
      >
        {session.user.name}
      </Link>
    </>
  );
}
