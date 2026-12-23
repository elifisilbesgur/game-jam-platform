// Piksel imleç ve voksel modeller: çizim verisi bozulursa (kayık satır, bilinmeyen renk, yanlış oda) test düşer.

import { describe, expect, it } from "vitest";
import { CURSOR_COLORS, cursorCss, CURSORS, ZONE_CURSORS } from "@/components/pixel/cursor-art";
import { studioZones } from "@/components/site-links";
import { Part } from "@/components/voxel/engine";
import { buildCharacter } from "@/components/voxel/models";

describe("piksel imleç", () => {
  it.each(Object.entries(CURSORS))("%s: satırlar eşit, renkler tanımlı, tıklama noktası dolu bir piksel", (_, { hot, rows }) => {
    for (const row of rows) {
      expect(row).toHaveLength(rows[0].length);
      for (const c of row) expect(c === "." || c in CURSOR_COLORS).toBe(true);
    }
    expect(rows[hot[1]][hot[0]]).not.toBe(".");
  });

  it("oda imleçleri gerçek odalara bağlıdır ve CSS'te yer alır", () => {
    const ids = studioZones(null).map((z) => z.id as string);
    const css = cursorCss(() => "data:,x");
    for (const zone of Object.keys(ZONE_CURSORS)) {
      expect(ids).toContain(zone);
      expect(css).toContain(`data-zone="${zone}"`);
    }
  });
});

describe("voksel modeller", () => {
  const faceCount = (p: Part) => p.faces().reduce((n, f) => n + f.length, 0);

  it("yalnızca dıştan görünen yüzler çizilir", () => {
    expect(faceCount(new Part().dot(0, 0, 0, "#ffffff"))).toBe(6);
    // 3×3×3 küpün 6 yüzünde 9'ar kare vardır; içerideki küp hiç çizilmez.
    expect(faceCount(new Part().box(0, 0, 0, 3, 3, 3, "#ffffff"))).toBe(54);
  });

  it("göz kırpma yalnızca renkleri değiştirir, yüz sayısını değiştirmez", () => {
    const character = buildCharacter("PROGRAMMER", "standing");
    const before = faceCount(character.head);
    character.setBlink(true);
    expect(faceCount(character.head)).toBe(before);
  });

  it("model parçalarının renkleri #rrggbb biçimindedir", () => {
    const check = (p: Part) => {
      for (const f of p.faces().flat()) expect(f.color).toMatch(/^#[0-9a-f]{6}$/);
      p.children.forEach(check);
    };
    check(buildCharacter("DESIGNER", "standing").model);
    check(buildCharacter("PROGRAMMER", "sitting").model);
  });
});
