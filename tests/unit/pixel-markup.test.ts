import { describe, expect, it } from "vitest";
import { pixelMarkup } from "@/components/pixel/markup";
import type { PixelNode } from "@/components/pixel/kit";

const rect = (x: number, f: string, extra: Partial<Extract<PixelNode, { t: "r" }>> = {}): PixelNode => ({ t: "r", x, y: 2, w: 3, h: 4, f, ...extra });

describe("piksel sahne metni", () => {
  it("art arda gelen aynı renkli sade dikdörtgenleri birleştirir, çizim sırasını bozmaz", () => {
    expect(pixelMarkup([rect(0, "#111111"), rect(5, "#111111"), rect(9, "wall"), rect(1, "#111111")], "sc")).toBe(
      "<path d='M0 2h3v4h-3zM5 2h3v4h-3z' fill='#111111'/><path d='M9 2h3v4h-3z' fill='var(--sc-wall)'/><path d='M1 2h3v4h-3z' fill='#111111'/>",
    );
  });

  it("sınıfı ya da saydamlığı olan şekilleri ayrı tutar", () => {
    expect(pixelMarkup([rect(0, "#111111", { cls: "fx-glow" }), rect(0, "#111111", { o: 0.5 })])).toBe(
      "<rect x='0' y='2' width='3' height='4' fill='#111111' class='fx-glow'/><rect x='0' y='2' width='3' height='4' fill='#111111' fill-opacity='0.5'/>",
    );
  });

  it("grupları ve çokgenleri korur", () => {
    expect(pixelMarkup([{ t: "g", cls: "sn", children: [{ t: "p", points: "0,0 1,1 2,0", f: "wall" }] }])).toBe(
      "<g class='sn'><polygon points='0,0 1,1 2,0' fill='var(--px-wall)'/></g>",
    );
  });
});
