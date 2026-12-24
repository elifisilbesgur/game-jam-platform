// Ana sayfadaki canlı piksel stüdyo: asma katlı, büyük camlı bir oyun geliştirme ofisi.
// Sahne kodla çizilir (scene-art.ts) ve sunucuda SVG olarak basılır. Her bölüm gerçek bir
// sayfaya giden bağlantıdır; üzerine gelince ya da klavyeyle odaklanınca canlanır.
// Gündüz/gece görünümü sitenin açık/koyu temasını izler.

import { pixelMarkup } from "@/components/pixel/markup";
import {
  ACTORS,
  BACK,
  LAMPS,
  MULLIONS,
  OUTSIDE,
  pixelTextNodes,
  SCENE_H,
  SCENE_W,
  STRUCTURE,
  WINDOW_CLIP,
  ZONES,
  type SceneNode,
} from "./scene-art";
import { ParallaxStage } from "./parallax-stage";
import "./studio.css";
import type { StudioZoneLink } from "@/components/site-links";

export type StudioHotspot = StudioZoneLink;

// Değişmeyen katmanlar modül yüklenirken bir kez SVG metnine çevrilir (bkz. pixel/markup.ts).
const draw = (nodes: readonly SceneNode[]) => pixelMarkup(nodes, "sc");
const BACK_MARKUP =
  draw(BACK) +
  `<g clip-path='url(#studio-window)'><g class='par par-far'>${draw(OUTSIDE.far)}</g>` +
  `<g class='par par-mid'>${draw(OUTSIDE.mid)}</g><g class='par par-near'>${draw(OUTSIDE.near)}</g></g>` +
  draw(MULLIONS) +
  draw(LAMPS) +
  draw(STRUCTURE);
const ACTOR_MARKUP = draw(ACTORS);
const ZONE_MARKUP = Object.fromEntries(Object.entries(ZONES).map(([id, zone]) => [id, draw(zone.nodes)])) as Record<
  keyof typeof ZONES,
  string
>;

/** Program panosunun üstündeki dijital saat: öne çıkan etkinliğin gerçek geri sayımı (GG:SS). */
function Clock({ text }: { text: string }) {
  return (
    <g aria-hidden>
      <rect x={290} y={76} width={28} height={11} fill="#1b1630" />
      <rect x={291} y={77} width={26} height={9} fill="#0f1830" />
      {pixelTextNodes(text, 304 - Math.floor((text.length * 4 - 1) / 2), 79, "#f6c453").map(
        (n) => n.t === "r" && <rect key={`${n.x}-${n.y}`} x={n.x} y={n.y} width={n.w} height={n.h} fill={n.f} />,
      )}
      <rect x={288} y={74} width={32} height={15} fill="#f6c453" fillOpacity={0.08} className="sn fx-glow" />
    </g>
  );
}

export function StudioScene({
  hotspots,
  caption,
  clock,
}: {
  hotspots: readonly StudioHotspot[];
  caption: string;
  /** Panodaki saatte gösterilecek metin, ör. "13:22". */
  clock: string;
}) {
  return (
    <figure className="flex flex-col gap-3">
      {/* Telefonda sahne ekrana sığar (etiketsiz, bir bakışta bütün stüdyo); odalar altta büyük kartlardır.
          Tablet ve üstünde etiketli tam sahne. */}
      <ParallaxStage className="studio overflow-hidden rounded-xl border border-zinc-300/80 bg-zinc-200 shadow-[0_24px_70px_-30px_rgba(60,40,140,0.55)] ring-4 ring-white/60 [scrollbar-width:thin] dark:border-white/10 dark:bg-zinc-900 dark:ring-white/5">
        <div className="@container relative">
        <svg
          viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
          className="block h-auto w-full"
          shapeRendering="crispEdges"
          role="group"
          aria-label="Canlı piksel oyun stüdyosu. Asma katta etkinlik arşivi, fotoğraf sergisi ve ödül salonu; alt katta atari köşesi, geliştirici masaları, program panosu ve neon tabelalı sahne var. Bölümler ilgili sayfalara bağlantıdır."
        >
          <defs>
            <clipPath id="studio-window">
              <rect x={WINDOW_CLIP.x} y={WINDOW_CLIP.y} width={WINDOW_CLIP.w} height={WINDOW_CLIP.h} />
            </clipPath>
          </defs>

          <g aria-hidden dangerouslySetInnerHTML={{ __html: BACK_MARKUP }} />

          {hotspots.map((h) => {
            const z = ZONES[h.id];
            const a = z.area;
            const name = h.requiresLogin ? `${h.label} (giriş gerekir)` : h.label;
            return (
              <a key={h.id} href={h.href} className="zone" data-zone={h.id} aria-label={name}>
                <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="transparent" />
                <g aria-hidden dangerouslySetInnerHTML={{ __html: ZONE_MARKUP[h.id] }} />
                {h.id === "program" && <Clock text={clock} />}
                <rect className="zone-hl" x={a.x} y={a.y} width={a.w} height={a.h} fill="#ecfccb" fillOpacity={0.08} />
                <rect
                  className="zone-outline"
                  x={a.x + 1}
                  y={a.y + 1}
                  width={a.w - 2}
                  height={a.h - 2}
                  fill="none"
                  stroke="#bef264"
                  strokeWidth={0.8}
                  strokeDasharray="3 2"
                  shapeRendering="geometricPrecision"
                />
              </a>
            );
          })}

          <g aria-hidden dangerouslySetInnerHTML={{ __html: ACTOR_MARKUP }} />
        </svg>
        {/* Etiketler SVG'nin üstünde HTML katmanıdır (tıklamayı bölüme bırakır); bölümün üzerine gelince parlar. */}
        {hotspots.map((h) => {
          const l = ZONES[h.id].label;
          return (
            <span
              key={h.id}
              data-chip={h.id}
              aria-hidden
              className="zone-chip pointer-events-none absolute hidden md:inline-flex items-center gap-[0.35cqw] whitespace-nowrap rounded-[0.4cqw] border border-zinc-300 bg-white/95 px-[0.55cqw] py-[0.3cqw] text-[0.95cqw] font-medium leading-none text-zinc-800 shadow-sm dark:border-white/45 dark:bg-[#1b1e35]/95 dark:text-white"
              style={{ left: `${(l.x / SCENE_W) * 100}%`, top: `${(l.y / SCENE_H) * 100}%` }}
            >
              <span>{h.icon}</span>
              {h.label}
              {h.requiresLogin && (
                <svg viewBox="0 0 10 10" className="size-[0.8cqw]" fill="currentColor">
                  <rect x="1.5" y="4.5" width="7" height="5" rx="1" />
                  <path d="M3 4.5V3a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                </svg>
              )}
            </span>
          );
        })}
        </div>
      </ParallaxStage>
      <figcaption className="text-center text-xs text-zinc-500 dark:text-zinc-400">
        <span className="hidden md:inline">{caption}</span>
        <span className="md:hidden">Bir odaya dokun, içeri gir.</span>
      </figcaption>
      <ul aria-label="Stüdyo odaları" className="reveal-group grid grid-cols-2 gap-2.5 md:hidden">
        {hotspots.map((h, i) => (
          <li key={h.id} className={i === hotspots.length - 1 && hotspots.length % 2 ? "col-span-2" : undefined} style={{ "--i": i } as React.CSSProperties}>
            <a
              href={h.href}
              data-room={h.id}
              className="room-card group flex h-full items-center gap-3 rounded-xl border border-zinc-200/80 bg-white/85 p-3 shadow-[0_12px_30px_-22px_rgba(20,20,40,0.7)] backdrop-blur-md active:scale-[0.97] dark:border-white/10 dark:bg-zinc-950/75"
            >
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-lime-300/25 text-xl ring-1 ring-lime-500/30 dark:bg-lime-300/10 dark:ring-lime-300/25">
                {h.icon}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-semibold leading-tight text-zinc-900 dark:text-white">
                  {h.short}
                  {h.requiresLogin && <span className="sr-only"> (giriş gerekir)</span>}
                </span>
                <span className="truncate text-xs text-zinc-600 dark:text-zinc-400">{h.blurb}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </figure>
  );
}
