// Ana sayfadaki etkileşimli stüdyo: iki katlı (asma katlı) bir oyun geliştirme ofisinin
// gündüz ve gece görselleri. Görünen görsel sitenin açık/koyu temasını izler.
// Her bölüm gerçek bir modüle giden bağlantıdır; bağlantılar dışarıdan (page.tsx) verilir.
//
// Görsellerde gömülü yazılar var; sitenin kendi etiketleri bu yazıların tam üstüne oturur.
// Böylece etiketler her boyutta keskin kalır, ekran okuyucu okuyabilir, metin koddan değişebilir.
// Koordinatlar görselin kendi piksellerindedir (1184×378) ve yüzdeye çevrilir.

import Image from "next/image";
import Link from "next/link";
import nightImage from "../../../assets/studio/studio-gece.webp";
import dayImage from "../../../assets/studio/studio-gunduz.webp";

const W = 1184;
const H = 378;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** area: tıklanabilir bölge; label: etiketin yeri (görseldeki gömülü etiketi tam örter). */
export const STUDIO_AREAS = {
  archive: { area: { x: 0, y: 0, w: 400, h: 168 }, label: { x: 162, y: 48, w: 183, h: 28 } },
  gallery: { area: { x: 400, y: 0, w: 380, h: 168 }, label: { x: 506, y: 70, w: 168, h: 28 } },
  jury: { area: { x: 780, y: 0, w: 404, h: 168 }, label: { x: 862, y: 32, w: 160, h: 28 } },
  arcade: { area: { x: 0, y: 170, w: 300, h: 208 }, label: { x: 94, y: 201, w: 180, h: 30 } },
  desks: { area: { x: 300, y: 170, w: 355, h: 208 }, label: { x: 456, y: 203, w: 162, h: 30 } },
  program: { area: { x: 655, y: 170, w: 250, h: 208 }, label: { x: 670, y: 174, w: 194, h: 31 } },
  stage: { area: { x: 905, y: 170, w: 279, h: 208 }, label: { x: 952, y: 334, w: 172, h: 28 } },
} as const satisfies Record<string, { area: Box; label: Box }>;

export type StudioAreaId = keyof typeof STUDIO_AREAS;

export interface StudioHotspot {
  id: StudioAreaId;
  href: string;
  label: string;
  /** Hızlı erişim çubuğunda kullanılan kısa ad. */
  short: string;
  icon: string;
  /** Hedef sayfa giriş istiyorsa etikette kilit gösterilir ve ekran okuyucuya söylenir. */
  requiresLogin?: boolean;
}

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

export function StudioScene({ hotspots, caption }: { hotspots: readonly StudioHotspot[]; caption: string }) {
  return (
    <figure className="flex flex-col gap-3">
      {/* Dar ekranlarda sahne büyük kalır ve yana kaydırılır; etiketler okunur, bölgeler parmakla seçilebilir. */}
      <div
        className="overflow-x-auto overscroll-x-contain rounded-xl border border-zinc-300/80 bg-zinc-200 shadow-[0_24px_70px_-30px_rgba(60,40,140,0.55)] ring-4 ring-white/60 [scrollbar-width:thin] dark:border-white/10 dark:bg-zinc-900 dark:ring-white/5"
      >
        <div className="@container relative aspect-[1184/378] w-full min-w-[760px]">
          <Image
            src={dayImage}
            alt=""
            priority
            fill
            sizes="(min-width: 1280px) 1232px, 100vw"
            className="object-cover dark:hidden"
          />
          <Image
            src={nightImage}
            alt=""
            priority
            fill
            sizes="(min-width: 1280px) 1232px, 100vw"
            className="hidden object-cover dark:block"
          />
          <p className="sr-only">
            İki katlı bir oyun geliştirme stüdyosu. Asma katta etkinlik arşivi, büyük kampüs pencereleri ve ödül salonu;
            alt katta atari makineli oyun vitrini, geliştirici masaları, program ve görev panoları ile neon tabelalı bir
            sahne var.
          </p>
          {hotspots.map((h) => {
            const { area: a, label: l } = STUDIO_AREAS[h.id];
            return (
              <Link
                key={h.id}
                href={h.href}
                aria-label={h.requiresLogin ? `${h.label} (giriş gerekir)` : h.label}
                className="group absolute rounded-md outline-2 -outline-offset-4 outline-transparent transition-[outline-color,background-color] duration-150 outline-dashed hover:bg-amber-200/10 hover:outline-amber-400 focus-visible:bg-amber-200/10 focus-visible:outline-amber-400"
                style={{ left: pct(a.x, W), top: pct(a.y, H), width: pct(a.w, W), height: pct(a.h, H) }}
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute hidden items-center justify-center gap-[0.4cqw] whitespace-nowrap rounded-[0.55cqw] border border-zinc-300 bg-white px-[0.7cqw] text-[1.15cqw] font-medium text-zinc-800 shadow-md transition-colors group-hover:border-amber-400 group-focus-visible:border-amber-400 @min-[700px]:flex dark:border-white/45 dark:bg-[#1b1e35] dark:text-white"
                  style={{
                    left: pct(l.x - a.x, a.w),
                    top: pct(l.y - a.y, a.h),
                    minWidth: pct(l.w, a.w),
                    height: pct(l.h, a.h),
                  }}
                >
                  <span>{h.icon}</span>
                  {h.label}
                  {h.requiresLogin && (
                    <svg viewBox="0 0 10 10" className="size-[0.9cqw]" fill="currentColor">
                      <rect x="1.5" y="4.5" width="7" height="5" rx="1" />
                      <path d="M3 4.5V3a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                    </svg>
                  )}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
      <figcaption className="text-center text-xs text-zinc-500 dark:text-zinc-400">
        {caption}
        <span className="md:hidden"> Sahneyi parmağınla yana kaydırabilirsin.</span>
      </figcaption>
    </figure>
  );
}
