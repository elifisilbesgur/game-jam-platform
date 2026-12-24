// Piksel sahne ağacını hazır SVG metnine çevirir (sunucuda, modül yüklenirken bir kez).
//
// Sahnelerde binlerce dikdörtgen var. Bunlar React öğesi olarak basılırsa her istekte tek tek işlenir ve
// aynı liste sayfa verisinde (RSC) bir kez daha gönderilir. Değişmeyen çizim bu yüzden tek bir metin olarak
// basılır: `<g dangerouslySetInnerHTML={{ __html: pixelMarkup(...) }} />`.
// Art arda gelen, aynı renkteki sade dikdörtgenler tek bir <path> içinde birleştirilir; görüntü aynıdır,
// sayfa küçülür. Sınıfı (hareket, gündüz/gece) ya da saydamlığı olan şekiller ayrı kalır.
// Metin yalnızca koddaki sabit çizimlerden üretilir; kullanıcı verisi buraya hiçbir zaman girmez.

import type { PixelNode } from "./kit";

type Rect = Extract<PixelNode, { t: "r" }>;

const isPlain = (n: PixelNode | undefined): n is Rect => n?.t === "r" && n.cls === undefined && n.o === undefined && n.w > 0 && n.h > 0;

export function pixelMarkup(nodes: readonly PixelNode[], varPrefix = "px"): string {
  const attrs = (n: Exclude<PixelNode, { t: "g" }>) =>
    `fill='${n.f.startsWith("#") ? n.f : `var(--${varPrefix}-${n.f})`}'` +
    (n.o === undefined ? "" : ` fill-opacity='${n.o}'`) +
    (n.cls === undefined ? "" : ` class='${n.cls}'`);

  let out = "";
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]!;
    if (n.t === "g") {
      out += `<g${n.cls === undefined ? "" : ` class='${n.cls}'`}>${pixelMarkup(n.children, varPrefix)}</g>`;
    } else if (n.t === "p") {
      out += `<polygon points='${n.points}' ${attrs(n)}/>`;
    } else {
      let d = "";
      if (isPlain(n)) {
        for (let next: PixelNode | undefined = n; isPlain(next) && next.f === n.f; next = nodes[++i]) {
          d += `M${next.x} ${next.y}h${next.w}v${next.h}h${-next.w}z`;
        }
        i--; // döngü, birleşmeyen ilk şekilde durdu; o şekil sıradaki turda işlenir
      }
      out += d ? `<path d='${d}' ${attrs(n)}/>` : `<rect x='${n.x}' y='${n.y}' width='${n.w}' height='${n.h}' ${attrs(n)}/>`;
    }
  }
  return out;
}
