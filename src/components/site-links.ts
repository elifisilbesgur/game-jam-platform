// Üst menü, ana sayfadaki hızlı erişim çubuğu ve stüdyo sahnesi aynı bağlantıları kullanır.
// Etkinliğe bağlı bağlantılar öne çıkan etkinliğin adresinden üretilir.

import type { EventPhaseType } from "@/generated/prisma/client";

export interface NavLink {
  href: string;
  label: string;
}

export interface FeaturedRef {
  slug: string;
  /** Şu an açık aşama; başvuru açıksa "Başvurular" doğrudan forma gider. */
  openPhase: EventPhaseType | null;
  /** Etkinlik sayfasında takvim bloğu görünüyor mu (düzeni organizatör belirler). */
  timelineVisible: boolean;
}

export function calendarHref(f: FeaturedRef | null): string {
  if (!f) return "/arsiv";
  return f.timelineVisible ? `/etkinlik/${f.slug}#timeline` : `/etkinlik/${f.slug}`;
}

export function applyHref(f: FeaturedRef | null): string {
  if (!f) return "/panel";
  return f.openPhase === "APPLICATION" ? `/etkinlik/${f.slug}/basvuru` : `/etkinlik/${f.slug}`;
}

export function mainNav(f: FeaturedRef | null): NavLink[] {
  const links: NavLink[] = [];
  if (f) {
    links.push({ href: applyHref(f), label: "Başvurular" });
    links.push({ href: calendarHref(f), label: "Takvim" });
  }
  links.push({ href: "/oyunlar", label: "Oyun Vitrini" });
  if (f) {
    links.push({ href: `/etkinlik/${f.slug}/sonuclar`, label: "Ödüller" });
    links.push({ href: `/etkinlik/${f.slug}/galeri`, label: "Galeri" });
  }
  links.push({ href: "/arsiv", label: "Arşiv" });
  return links;
}
