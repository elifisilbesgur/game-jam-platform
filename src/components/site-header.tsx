// Üst menü. Giriş yapan kullanıcı okunmamış bildirim sayısını görür.

import Link from "next/link";
import { Suspense } from "react";
import { getCurrentSession } from "@/lib/auth/server";
import { unreadCount } from "@/modules/notify/service";

const link = "text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100";

export function SiteHeader() {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <nav aria-label="Ana menü" className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-4 px-6 py-3">
        <Link href="/" className="font-semibold">
          Game Jam
        </Link>
        <Link href="/oyunlar" className={link}>
          Oyunlar
        </Link>
        <Link href="/arsiv" className={link}>
          Arşiv
        </Link>
        <Link href="/belge-dogrula" className={link}>
          Belge doğrula
        </Link>
        <div className="ml-auto flex items-center gap-4">
          <Suspense fallback={null}>
            <UserLinks />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}

async function UserLinks() {
  const session = await getCurrentSession();
  if (!session) {
    return (
      <Link href="/giris" className={link}>
        Giriş yap
      </Link>
    );
  }
  const unread = await unreadCount(session.user.id);
  return (
    <>
      <Link href="/bildirimler" className={link} aria-label={`Bildirimler, ${unread} okunmamış`}>
        Bildirimler
        {unread > 0 && (
          <span className="ml-1 rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-semibold text-white" aria-hidden>
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </Link>
      <Link href="/belgelerim" className={link}>
        Belgelerim
      </Link>
      <Link href="/panel" className={link}>
        {session.user.name}
      </Link>
    </>
  );
}
