// Arşivdeki örnek fotoğraflar: ana sayfadaki piksel stüdyonun odalarından alınan kareler (3:2, sharp ile üretilir).
// Çizim ve renkler siteninkiyle aynıdır; gerçek kişi ya da dışarıdan alınmış görsel içermez.

import { readFileSync } from "node:fs";
import { pixelMarkup } from "../src/components/pixel/markup";
import { ACTORS, BACK, LAMPS, MULLIONS, OUTSIDE, STRUCTURE, WINDOW_CLIP, ZONES, type SceneNode } from "../src/components/studio/scene-art";

type Light = "day" | "night";

export interface DemoPhoto {
  title: string;
  /** Sahnenin (416×144) içinden alınan bölgenin sol üst köşesi ve genişliği. */
  x: number;
  y: number;
  w: number;
  light: Light;
}

export const ARCHIVE_PHOTOS: DemoPhoto[] = [
  { title: "İlk kupa sahibini buldu", x: 280, y: 4, w: 93, light: "day" },
  { title: "Fikirler koda dönüşüyor", x: 141, y: 74, w: 93, light: "day" },
  { title: "Fener Bekçisi ilk kez oynandı", x: 4, y: 74, w: 93, light: "night" },
  { title: "Görevler panoya asıldı", x: 230, y: 74, w: 93, light: "night" },
];

/** Gündüz ve gece paletleri studio.css'ten okunur; renkler iki yerde tutulmaz. */
function palette(light: Light): Map<string, string> {
  const css = readFileSync(new URL("../src/components/studio/studio.css", import.meta.url), "utf8");
  const block = (selector: string) => css.slice(css.indexOf(`${selector} {`)).split("}")[0];
  const colors = new Map<string, string>();
  for (const part of light === "day" ? [block("\n.studio")] : [block("\n.studio"), block("\n.dark .studio")]) {
    for (const [, name, value] of part.matchAll(/--(sc-\w+):\s*(#[0-9a-f]{6})/gi)) colors.set(name, value);
  }
  return colors;
}

/** Karede görünmeyecek şekiller: diğer ışığın öğeleri ve yalnızca fareyle üzerine gelince çıkan tepkiler. */
function visible(nodes: readonly SceneNode[], light: Light): SceneNode[] {
  const hidden = light === "day" ? "sn" : "sd";
  return nodes
    .filter((n) => !n.cls?.split(" ").some((c) => c === hidden || c.startsWith("rx-")))
    .map((n) => (n.t === "g" ? { ...n, children: visible(n.children, light) } : n));
}

export async function renderDemoPhoto({ x, y, w, light }: DemoPhoto): Promise<Buffer> {
  const colors = palette(light);
  const draw = (nodes: readonly SceneNode[]) => pixelMarkup(visible(nodes, light), "sc");
  const clip = WINDOW_CLIP;
  const scene =
    draw(BACK) +
    `<g clip-path='url(#pencere)'>${draw(OUTSIDE.far)}${draw(OUTSIDE.mid)}${draw(OUTSIDE.near)}</g>` +
    [MULLIONS, LAMPS, STRUCTURE, ...Object.values(ZONES).map((z) => z.nodes), ACTORS].map(draw).join("");
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='800' viewBox='${x} ${y} ${w} ${(w * 2) / 3}' shape-rendering='crispEdges'>` +
    `<clipPath id='pencere'><rect x='${clip.x}' y='${clip.y}' width='${clip.w}' height='${clip.h}'/></clipPath>` +
    scene.replace(/var\(--(sc-\w+)\)/g, (_, name: string) => {
      const color = colors.get(name);
      if (!color) throw new Error(`studio.css içinde renk yok: --${name}`);
      return color;
    }) +
    `</svg>`;
  const sharp = (await import("sharp")).default;
  return sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();
}
