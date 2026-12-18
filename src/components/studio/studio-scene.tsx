// Ana sayfadaki etkileşimli piksel stüdyo. Sahne kodla çizilir (scene-art.ts);
// üzerindeki her bölge gerçek bir modüle giden bağlantıdır. Gündüz/gece görünümü
// sitenin açık/koyu temasını izler.

import Link from "next/link";
import { HOTSPOT_AREAS, SCENE_H, SCENE_W, type HotspotId } from "./scene-art";
import { sceneMarkup, SCENE_VIEWBOX } from "./scene-svg";
import "./studio.css";

export interface StudioHotspot {
  id: HotspotId;
  href: string;
  label: string;
  icon: string;
  /** Hedef sayfa giriş istiyorsa etikette kilit gösterilir ve ekran okuyucuya söylenir. */
  requiresLogin?: boolean;
}

const LABEL_POSITION = {
  inside: "left-1 top-1",
  "inside-right": "right-1 top-1",
  bottom: "left-1/2 top-full -translate-x-1/2 translate-y-1",
} as const;

// Şekiller koddan gelir ve değişmez; SVG metni modül yüklenirken bir kez üretilir.
const MARKUP = sceneMarkup();

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

export function StudioScene({ hotspots, caption }: { hotspots: readonly StudioHotspot[]; caption: string }) {
  return (
    <figure className="studio flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-xl border border-zinc-300/70 bg-zinc-200 shadow-[0_20px_60px_-25px_rgba(60,40,140,0.45)] dark:border-white/10 dark:bg-zinc-900">
        <svg
          viewBox={SCENE_VIEWBOX}
          className="block h-auto w-full"
          shapeRendering="crispEdges"
          role="img"
          aria-label="Kesitten görülen üç katlı piksel bir oyun stüdyosu binası. Çatıda BAÜN GAME JAM neon tabelası; üst katta arşiv kütüphanesi ile jüri ve ödül salonu; orta katta eğitim sınıfı, foto stüdyosu ve planlama odası; zemin katta atari salonu, jam alanı ve başvuru lobisi. Solda katlar arasında bir asansör çalışıyor, atari salonunda bir kedi uyuyor."
          dangerouslySetInnerHTML={{ __html: MARKUP }}
        />
        {hotspots.map((h) => {
          const a = HOTSPOT_AREAS[h.id];
          return (
            <Link
              key={h.id}
              href={h.href}
              aria-label={h.requiresLogin ? `${h.label} (giriş gerekir)` : h.label}
              className="group absolute rounded-[4px] outline-2 outline-offset-0 outline-transparent transition-[outline-color,background-color] duration-150 outline-dashed hover:bg-amber-200/10 hover:outline-amber-500 focus-visible:bg-amber-200/10 focus-visible:outline-amber-500 dark:hover:outline-amber-300 dark:focus-visible:outline-amber-300"
              style={{
                left: pct(a.x, SCENE_W),
                top: pct(a.y, SCENE_H),
                width: pct(a.w, SCENE_W),
                height: pct(a.h, SCENE_H),
              }}
            >
              <span
                aria-hidden
                className={`font-pixel pointer-events-none absolute z-10 hidden whitespace-nowrap ${LABEL_POSITION[a.label]} rounded-md border border-white/35 bg-[#14122b]/85 px-2 py-0.5 text-[11px] leading-5 text-white shadow-lg backdrop-blur-sm transition-colors group-hover:block group-hover:border-amber-300 group-focus-visible:block group-focus-visible:border-amber-300 lg:block 2xl:text-xs`}
              >
                <span className="mr-1">{h.icon}</span>
                {h.label}
                {h.requiresLogin && (
                  <svg viewBox="0 0 10 10" className="ml-1 inline size-2.5 align-[-1px]" fill="currentColor">
                    <rect x="1.5" y="4.5" width="7" height="5" rx="1" />
                    <path d="M3 4.5V3a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                )}
              </span>
            </Link>
          );
        })}
      </div>
      <figcaption className="text-center text-xs text-zinc-500 dark:text-zinc-400">{caption}</figcaption>
    </figure>
  );
}
