// Ana sayfanın arka planı: stüdyo binasının dışındaki kampüs (bkz. campus-backdrop.ts).
// Yalnızca süstür; ekran okuyuculardan gizlidir ve tıklamaları engellemez.

import { pixelMarkup } from "@/components/pixel/markup";
import { CAMPUS_H, CAMPUS_SCENE, CAMPUS_W } from "./campus-backdrop";
import "./campus.css";

const MARKUP = pixelMarkup(CAMPUS_SCENE, "cp");

export function CampusBackdrop() {
  return (
    <div aria-hidden className="campus-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <svg
        viewBox={`0 0 ${CAMPUS_W} ${CAMPUS_H}`}
        preserveAspectRatio="xMidYMax slice"
        shapeRendering="crispEdges"
        className="h-full w-full"
        dangerouslySetInnerHTML={{ __html: MARKUP }}
      />
      {/* Yazıların okunması için ortada çok hafif bir perde. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgb(247_246_253/0.55),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_50%_35%,rgb(17_18_42/0.55),transparent_65%)]" />
    </div>
  );
}
