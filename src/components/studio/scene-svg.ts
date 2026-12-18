// Sahne şekillerini SVG <rect> listesine çevirir. Hem bileşen hem önizleme betiği kullanır.

import { SCENE_H, SCENE_SHAPES, SCENE_W, type Shape } from "./scene-art";

export function shapeFill(f: string): string {
  return f.startsWith("#") ? f : `var(--sc-${f})`;
}

export function shapeClass(s: Shape): string | undefined {
  const parts = [s.only ? `sc-${s.only}` : "", s.fx ? `fx-${s.fx}` : ""].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : undefined;
}

/** Sunucu tarafında bir kez üretilen SVG içeriği (dış <svg> etiketi hariç). */
export function sceneMarkup(): string {
  return SCENE_SHAPES.map((s) => {
    const cls = shapeClass(s);
    const opacity = s.o === undefined ? "" : ` opacity="${s.o}" style="--o:${s.o}"`;
    return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="${shapeFill(s.f)}"${opacity}${cls ? ` class="${cls}"` : ""}/>`;
  }).join("");
}

export const SCENE_VIEWBOX = `0 0 ${SCENE_W} ${SCENE_H}`;
