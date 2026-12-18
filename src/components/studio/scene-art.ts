// Ana sayfadaki piksel stüdyo binasının çizimi: kesitten görülen üç katlı bir yapı.
// Çatıda neon tabela; katlarda arşiv, jüri salonu, eğitim sınıfı, foto stüdyosu,
// planlama odası, atari salonu, jam alanı ve başvuru lobisi; solda çalışan bir asansör.
//
// Sahne 384×224 "piksellik" bir ızgaradır; her şekil bir dikdörtgendir.
// Renkler: "#rrggbb" sabit renk; "wall" gibi ad → --sc-wall CSS değişkeni (studio.css).
// only: yalnızca gündüz (d) / gece (n). fx: animasyon sınıfı (hareket azaltmada kapanır).

export const SCENE_W = 384;
export const SCENE_H = 224;

export type Fx =
  | "twinkle"
  | "twinkle2"
  | "blink"
  | "flicker"
  | "glow"
  | "screen"
  | "elevator"
  | "walk"
  | "flash"
  | "beacon";

export interface Shape {
  x: number;
  y: number;
  w: number;
  h: number;
  f: string;
  o?: number;
  only?: "d" | "n";
  fx?: Fx;
}

/** Etiketin yeri: odanın içinde sol/sağ üst köşe ya da bölgenin altında. */
export type LabelPlacement = "inside" | "inside-right" | "bottom";

// Kat düzeni (y): çatı döşemesi 30–34, kat 3: 34–92, kat 2: 96–152, kat 1: 156–212, zemin 212–224.
const F3 = 34;
const F2 = 96;
const F1 = 156;
const FLOOR_H = 56;

/** Tıklanabilir bölgeler. Bağlantılar studio-scene.tsx'e dışarıdan verilir. */
export const HOTSPOT_AREAS = {
  sign: { x: 128, y: 4, w: 128, h: 26, label: "bottom" },
  archive: { x: 46, y: F3, w: 130, h: FLOOR_H, label: "inside" },
  jury: { x: 178, y: F3, w: 188, h: FLOOR_H, label: "inside-right" },
  training: { x: 46, y: F2, w: 124, h: FLOOR_H, label: "inside" },
  gallery: { x: 172, y: F2, w: 90, h: FLOOR_H, label: "inside" },
  planning: { x: 264, y: F2, w: 102, h: FLOOR_H, label: "inside" },
  arcade: { x: 46, y: F1, w: 74, h: FLOOR_H, label: "inside" },
  jam: { x: 122, y: F1, w: 168, h: FLOOR_H, label: "inside" },
  lobby: { x: 292, y: F1, w: 74, h: FLOOR_H, label: "inside" },
} as const satisfies Record<string, { x: number; y: number; w: number; h: number; label: LabelPlacement }>;

export type HotspotId = keyof typeof HOTSPOT_AREAS;

const shapes: Shape[] = [];

function r(x: number, y: number, w: number, h: number, f: string, extra: Partial<Shape> = {}) {
  shapes.push({ x, y, w, h, f, ...extra });
}

/** Köşeleri bir piksel kırpılmış dikdörtgen. */
function blob(x: number, y: number, w: number, h: number, f: string, extra: Partial<Shape> = {}) {
  r(x + 1, y, w - 2, h, f, extra);
  r(x, y + 1, w, h - 2, f, extra);
}

/** Tekrarlanabilir sözde rastgele sayı: sahne her çizimde aynı kalır. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

// 5 satırlık piksel yazı tipi. dy: ilk satırın kaydırması (Ü'nün noktaları gibi).
const GLYPHS: Record<string, { rows: string[]; dy?: number }> = {
  A: { rows: ["010", "101", "111", "101", "101"] },
  B: { rows: ["110", "101", "110", "101", "110"] },
  E: { rows: ["111", "100", "110", "100", "111"] },
  G: { rows: ["111", "100", "101", "101", "111"] },
  J: { rows: ["001", "001", "001", "101", "111"] },
  M: { rows: ["10001", "11011", "10101", "10001", "10001"] },
  N: { rows: ["1001", "1101", "1011", "1001", "1001"] },
  R: { rows: ["110", "101", "110", "101", "101"] },
  U: { rows: ["101", "101", "101", "101", "111"] },
  Ü: { rows: ["101", "000", "101", "101", "101", "101", "111"], dy: -2 },
  Ş: { rows: ["111", "100", "111", "001", "111", "010"] },
  V: { rows: ["101", "101", "101", "101", "010"] },
  "0": { rows: ["111", "101", "101", "101", "111"] },
  "1": { rows: ["010", "110", "010", "010", "111"] },
  "2": { rows: ["111", "001", "111", "100", "111"] },
  "3": { rows: ["111", "001", "111", "001", "111"] },
  "4": { rows: ["101", "101", "111", "001", "001"] },
  "5": { rows: ["111", "100", "111", "001", "111"] },
  "7": { rows: ["111", "001", "001", "001", "001"] },
  "9": { rows: ["111", "101", "111", "001", "111"] },
  ":": { rows: ["0", "1", "0", "1", "0"] },
  " ": { rows: ["00", "00", "00", "00", "00"] },
};

function pixelText(text: string, x: number, y: number, f: string, scale = 1, extra: Partial<Shape> = {}) {
  let cx = x;
  for (const ch of text) {
    const g = GLYPHS[ch] ?? GLYPHS[" "];
    g.rows.forEach((row, gy) =>
      [...row].forEach((bit, gx) => {
        if (bit === "1") r(cx + gx * scale, y + (gy + (g.dy ?? 0)) * scale, scale, scale, f, extra);
      }),
    );
    cx += (g.rows[0].length + 1) * scale;
  }
}

/** Ayakta duran kişi (26 px boy); ayakları yBase'de. */
function person(x: number, yBase: number, shirt: string, hair: string, skin: string, extra: Partial<Shape> = {}) {
  const y = yBase - 26;
  r(x + 1, y + 1, 6, 6, skin, extra);
  r(x, y, 8, 3, hair, extra);
  r(x, y + 7, 8, 10, shirt, extra);
  r(x - 1, y + 8, 1, 7, shirt, extra);
  r(x + 8, y + 8, 1, 7, shirt, extra);
  r(x + 1, y + 17, 2, 9, "#2c2f4d", extra);
  r(x + 5, y + 17, 2, 9, "#2c2f4d", extra);
}

/** Arkadan görülen, oturan kişi (baş ve omuzlar). */
function seatedBack(x: number, y: number, shirt: string, hair: string) {
  r(x + 1, y, 6, 6, hair);
  r(x, y + 6, 8, 5, shirt);
}

/** Monitör ve arkasından görünen geliştirici. */
function devAtMonitor(mx: number, y: number, i: number) {
  const hairs = ["#2b1d16", "#e8b04b", "#6b3a2a", "#1d1d2b", "#b9572e"];
  const skins = ["#f1c7a3", "#c98f6b", "#e5b38e", "#8d5a3f", "#f0bf98"];
  r(mx + 5, y, 6, 7, skins[i % 5]);
  r(mx + 4, y - 1, 8, 3, hairs[i % 5]);
  if (i % 3 === 1) {
    r(mx + 3, y + 1, 1, 4, "#7c6cf0");
    r(mx + 12, y + 1, 1, 4, "#7c6cf0");
    r(mx + 4, y - 2, 8, 1, "#7c6cf0");
  }
  r(mx + 2, y + 6, 12, 3, i % 2 === 0 ? "#4b7bd9" : "#e8668e");
  r(mx - 1, y + 7, 18, 12, "#20223a");
  r(mx, y + 8, 16, 9, "#0f1830");
  const lines = ["#6fcf97", "#b18cf0", "#5ec3e8", "#f2b84b"];
  lines.forEach((c, li) => r(mx + 1 + ((i + li) % 3), y + 9 + li * 2, 5 + ((i * 3 + li * 5) % 8), 1, c));
  r(mx + 12, y + 15, 2, 1, "#ffffff", { fx: "blink" });
  r(mx - 2, y + 7, 20, 14, "#5ec3e8", { only: "n", o: 0.06, fx: "glow" });
  r(mx + 7, y + 19, 2, 2, "#20223a");
}

function trophy(tx: number, base: number, c: string, size = 1) {
  const w = 5 + size;
  r(tx, base - 8 - size, w, 4 + size, c);
  r(tx - 1, base - 7 - size, 1, 2, c);
  r(tx + w, base - 7 - size, 1, 2, c);
  r(tx + Math.floor(w / 2) - 1, base - 4, 2, 2, c);
  r(tx, base - 2, w, 2, "#8a5a2b");
  r(tx + 1, base - 8 - size, 1, 2, "#ffffff", { o: 0.6 });
}

function plant(px: number, base: number, tall: number) {
  r(px, base - 7, 7, 7, "pot");
  r(px, base - 7, 7, 1, "potShade");
  const leaf = seeded(px * 7 + base);
  for (let i = 0; i < tall; i++) {
    const lx = px + Math.floor(leaf() * 6) - 2;
    r(lx, base - 10 - i * 3, 3 + Math.floor(leaf() * 3), 2, i % 2 === 0 ? "leaf" : "leafDark");
  }
  r(px + 3, base - 7 - tall * 3, 1, tall * 3, "leafDark");
}

/** Oda: arka duvar, süpürgelik, zemin şeridi ve gece ışık konisi olan tavan lambası. */
function room(x: number, y: number, w: number, wall: string, lamps: number[]) {
  r(x, y, w, FLOOR_H, wall);
  r(x, y, w, 2, "#000000", { o: 0.12 });
  r(x, y + FLOOR_H - 5, w, 1, "#000000", { o: 0.15 });
  r(x, y + FLOOR_H - 4, w, 4, "roomFloor");
  for (const lx of lamps) {
    r(x + lx - 4, y + 2, 9, 2, "lampShade");
    r(x + lx - 3, y + 4, 7, 1, "#ffe9a8");
    for (let i = 0; i < 18; i++) {
      const half = 3 + Math.floor(i * 1.2);
      const o = Math.round(0.11 * (1 - i / 18) * 1000) / 1000;
      r(x + lx - half, y + 5 + i * 2.5, half * 2 + 1, 2.5, "#ffe9a8", { only: "n", o });
    }
  }
}

/* ================= Gökyüzü ve dış çevre ================= */

r(0, 0, SCENE_W, 212, "sky");
r(0, 120, SCENE_W, 92, "skyLow");
// Gündüz: güneş ve bulutlar.
blob(330, 8, 10, 10, "#ffd76a", { only: "d" });
for (const [cx, cy, cw] of [
  [22, 14, 22],
  [86, 22, 16],
  [276, 18, 20],
  [356, 34, 14],
] as const) {
  blob(cx, cy, cw, 4, "#ffffff", { only: "d", o: 0.9 });
  blob(cx + 4, cy - 2, cw - 8, 3, "#ffffff", { only: "d", o: 0.9 });
}
// Gece: ay ve yıldızlar.
blob(334, 9, 9, 9, "#f4efd2", { only: "n" });
r(336, 11, 2, 2, "#d9d2b0", { only: "n" });
r(339, 14, 2, 1, "#d9d2b0", { only: "n" });
const star = seeded(17);
for (let i = 0; i < 46; i++) {
  const sx = Math.floor(star() * SCENE_W);
  const sy = Math.floor(star() * 120);
  if (sx > 14 && sx < 370 && sy > 28) continue; // binanın arkasına yıldız koyma
  r(sx, sy, 1, 1, "#ffffff", { only: "n", fx: i % 2 ? "twinkle" : "twinkle2" });
}
// Uzaktaki şehir silueti (yanlarda).
const far = seeded(4);
for (const [from, to] of [
  [0, 16],
  [368, SCENE_W],
] as const) {
  for (let x = from; x < to; x += 5) {
    const h = 30 + Math.floor(far() * 40);
    r(x, 212 - h, 5, h, "bldgFar");
    for (let wy = 212 - h + 4; wy < 206; wy += 6) if (far() > 0.5) r(x + 2, wy, 1, 2, "#ffd27a", { only: "n" });
  }
}

// Zemin: kaldırım ve yol.
r(0, 212, SCENE_W, 4, "sidewalk");
r(0, 216, SCENE_W, 8, "street");
for (let x = 4; x < SCENE_W; x += 16) r(x, 220, 8, 1, "#f2d27a", { o: 0.7 });
// Sokak lambası (sağda) ve ağaç (solda).
r(376, 176, 2, 36, "#3a3d5c");
r(372, 174, 8, 3, "#3a3d5c");
r(373, 177, 6, 1, "#ffe9a8");
r(368, 178, 16, 34, "#ffe9a8", { only: "n", o: 0.07 });
r(6, 192, 3, 20, "#6b4a2f");
blob(0, 176, 15, 18, "leafDark");
blob(2, 172, 11, 12, "leaf");

/* ================= Bina gövdesi ================= */

r(14, 30, 356, 184, "facade");
// Döşemeler.
for (const y of [30, 92, 152, 212]) {
  r(14, y, 356, 4, "slab");
  r(14, y, 356, 1, "#ffffff", { o: 0.12 });
}
r(14, 212, 356, 2, "slab");

/* ================= Çatı ================= */

r(14, 27, 356, 3, "slab");
r(14, 26, 356, 1, "slabEdge");
// Su deposu.
r(30, 8, 22, 16, "tank");
r(30, 8, 22, 2, "tankTop");
r(30, 14, 22, 1, "#000000", { o: 0.2 });
for (const lx of [32, 48]) r(lx, 24, 2, 3, "#3a3d5c");
// Çatı bahçesi ve bank.
plant(62, 26, 3);
plant(72, 26, 4);
r(84, 21, 18, 2, "wood");
r(85, 23, 2, 3, "woodDark");
r(99, 23, 2, 3, "woodDark");
// Anten ve uçak ikaz lambası.
r(346, 4, 1, 22, "#3a3d5c");
r(342, 12, 9, 1, "#3a3d5c");
r(343, 8, 7, 1, "#3a3d5c");
r(345, 2, 3, 2, "#ff4f6d", { fx: "beacon" });
// Uydu çanağı.
blob(314, 15, 10, 8, "#d9dde8");
r(318, 23, 2, 3, "#3a3d5c");
r(318, 18, 2, 2, "#9aa0b8");

// Neon tabela: "BAÜN GAME JAM".
r(130, 6, 124, 20, "#151230");
r(131, 7, 122, 18, "#1f1840");
r(126, 2, 132, 28, "#ff5fd2", { only: "n", o: 0.08, fx: "glow" });
pixelText("BAÜN GAME JAM", 138, 11, "#ff7fe0", 2, { fx: "flicker" });
r(137, 22, 110, 1, "#5ee7f5", { o: 0.85 });
for (const lx of [144, 238]) r(lx, 26, 2, 1, "#3a3d5c");

/* ================= Asansör boşluğu (sol) ================= */

r(18, 34, 26, 178, "shaft");
r(30, 34, 1, 178, "#000000", { o: 0.25 });
for (const fy of [F3, F2, F1]) {
  // Her katta asansör kapısı çerçevesi ve kat göstergesi.
  r(20, fy + 22, 22, 30, "shaftDoor");
  r(21, fy + 23, 20, 29, "#000000", { o: 0.18 });
  r(28, fy + 18, 6, 3, "#1b1630");
  r(30, fy + 19, 2, 1, "#5ee7f5");
}
// Kabin (kat 1'de çizilir; animasyon onu katlar arasında taşır).
const CAR_Y = F1 + 24;
for (const [x, y, w, h, f] of [
  [22, CAR_Y, 18, 28, "#c6c1de"],
  [23, CAR_Y + 1, 16, 26, "#e9e5f6"],
  [30, CAR_Y + 1, 1, 26, "#b7b0d4"],
  [25, CAR_Y + 4, 3, 3, "#f1c7a3"],
  [24, CAR_Y + 7, 5, 8, "#6fcf97"],
] as const) {
  r(x, y, w, h, f, { fx: "elevator" });
}
r(22, 34, 1, 178, "#1b1630", { o: 0.5 });
r(39, 34, 1, 178, "#1b1630", { o: 0.5 });

/* ================= KAT 3: Arşiv kütüphanesi ================= */

room(46, F3, 130, "roomArchive", [40, 100]);
{
  const ox = 46;
  const bookColors = ["#7c6cf0", "#e8668e", "#5ec3e8", "#f2b84b", "#6fcf97", "#b18cf0", "#f08a5d", "#4b7bd9"];
  const book = seeded(5);
  for (const sx of [6, 32, 58]) {
    const x = ox + sx;
    r(x, F3 + 10, 24, 42, "woodDark");
    r(x + 2, F3 + 12, 20, 38, "shelfBack");
    for (const shelfY of [F3 + 23, F3 + 35, F3 + 47]) {
      r(x + 2, shelfY, 20, 2, "wood");
      let bx = x + 3;
      while (bx < x + 20) {
        const bw = 2 + Math.floor(book() * 2);
        const bh = 7 + Math.floor(book() * 4);
        if (bx + bw > x + 21) break;
        const c = bookColors[Math.floor(book() * bookColors.length)];
        if (sx === 58 && shelfY > F3 + 30) {
          // Son rafta yıllara göre arşiv kutuları.
          r(bx, shelfY - 9, 8, 9, "#c9935e");
          r(bx + 2, shelfY - 7, 4, 2, "#f4e6d0");
          bx += 9;
          continue;
        }
        r(bx, shelfY - bh, bw, bh, c);
        r(bx, shelfY - bh + 2, bw, 1, "#ffffff", { o: 0.3 });
        bx += bw + (book() > 0.85 ? 1 : 0);
      }
    }
  }
  // Kayan merdiven.
  r(ox + 85, F3 + 12, 1, 40, "wood");
  r(ox + 93, F3 + 12, 1, 40, "wood");
  for (let sy = F3 + 16; sy < F3 + 50; sy += 6) r(ox + 85, sy, 9, 1, "wood");
  // Okuma masası, lamba ve kitap okuyan kişi.
  r(ox + 100, F3 + 40, 26, 2, "wood");
  r(ox + 102, F3 + 42, 2, 10, "woodDark");
  r(ox + 122, F3 + 42, 2, 10, "woodDark");
  r(ox + 116, F3 + 34, 1, 6, "#3a3d5c");
  r(ox + 113, F3 + 32, 6, 2, "#6fcf97");
  r(ox + 112, F3 + 35, 8, 5, "#ffe9a8", { only: "n", o: 0.12 });
  r(ox + 104, F3 + 37, 7, 3, "#e8668e");
  r(ox + 104, F3 + 37, 7, 1, "#fbf8f1");
  person(ox + 106, F3 + 52, "#b18cf0", "#1d1d2b", "#e5b38e");
  r(ox + 103, F3 + 35, 4, 5, "#fbf8f1");
}

/* ================= KAT 3: Jüri ve ödül salonu ================= */

room(178, F3, 188, "roomJury", [40, 150]);
{
  const ox = 178;
  // Ahşap lambri.
  r(ox, F3 + 34, 188, 18, "panel");
  for (let x = ox + 6; x < ox + 188; x += 14) r(x, F3 + 34, 1, 18, "#000000", { o: 0.12 });
  // Ödül dolabı.
  r(ox + 4, F3 + 8, 40, 44, "woodDark");
  r(ox + 7, F3 + 11, 34, 30, "glass");
  r(ox + 8, F3 + 12, 1, 28, "#ffffff", { o: 0.25 });
  r(ox + 7, F3 + 25, 34, 2, "wood");
  r(ox + 7, F3 + 39, 34, 2, "wood");
  r(ox + 7, F3 + 41, 34, 10, "wood");
  r(ox + 23, F3 + 41, 1, 10, "woodDark");
  trophy(ox + 11, F3 + 25, "#f6c453", 2);
  trophy(ox + 28, F3 + 25, "#d9dde8", 1);
  trophy(ox + 11, F3 + 39, "#cd8a4c", 0);
  for (const [mx, mc] of [
    [ox + 27, "#f6c453"],
    [ox + 34, "#d9dde8"],
  ] as const) {
    r(mx, F3 + 28, 1, 5, "#e8566e");
    r(mx + 2, F3 + 28, 1, 5, "#4b7bd9");
    blob(mx - 1, F3 + 32, 5, 5, mc);
  }
  // Skor ekranı: kriter çubukları.
  r(ox + 54, F3 + 7, 62, 24, "#1b1630");
  r(ox + 56, F3 + 9, 58, 20, "#0f1830");
  const bars = [44, 36, 30, 22];
  const barColors = ["#f6c453", "#d9dde8", "#cd8a4c", "#7c6cf0"];
  bars.forEach((bw, i) => {
    r(ox + 59, F3 + 11 + i * 4.5, 3, 3, barColors[i]);
    r(ox + 64, F3 + 11 + i * 4.5, bw, 3, barColors[i], { o: 0.85 });
  });
  r(ox + 52, F3 + 5, 66, 28, "#5ec3e8", { only: "n", o: 0.06, fx: "glow" });
  // Jüri masası ve üç jüri üyesi.
  const judges = [
    ["#4b7bd9", "#2b1d16", "#e5b38e"],
    ["#e8668e", "#6b3a2a", "#c98f6b"],
    ["#6fcf97", "#1d1d2b", "#f1c7a3"],
  ] as const;
  judges.forEach(([shirt, hair, skin], i) => {
    const jx = ox + 64 + i * 18;
    r(jx + 1, F3 + 27, 6, 6, skin);
    r(jx, F3 + 26, 8, 3, hair);
    r(jx, F3 + 33, 8, 6, shirt);
    // Puan kartı.
    r(jx + 9, F3 + 30, 5, 6, "#fbf8f1");
    r(jx + 10, F3 + 32, 3, 1, i === 0 ? "#e8566e" : "#4b7bd9");
  });
  r(ox + 58, F3 + 39, 64, 3, "desk");
  r(ox + 58, F3 + 42, 64, 10, "#7c3a4f");
  r(ox + 58, F3 + 42, 64, 1, "#f6c453");
  // Sertifika çerçeveleri.
  for (const fx of [ox + 126, ox + 168]) {
    r(fx, F3 + 9, 14, 11, "#c9a24a");
    r(fx + 1, F3 + 10, 12, 9, "#fbf8f1");
    r(fx + 3, F3 + 12, 8, 1, "#9aa0b8");
    r(fx + 3, F3 + 14, 6, 1, "#9aa0b8");
    r(fx + 9, F3 + 16, 3, 2, "#e8566e");
  }
  // Kürsü: 2 · 1 · 3.
  const podium = [
    [ox + 130, 10, "#d9dde8", "2"],
    [ox + 146, 15, "#f6c453", "1"],
    [ox + 162, 9, "#cd8a4c", "3"],
  ] as const;
  for (const [px, ph, pc, num] of podium) {
    r(px, F3 + 52 - ph, 16, ph, pc);
    r(px, F3 + 52 - ph, 16, 1, "#ffffff", { o: 0.4 });
    pixelText(num, px + 7, F3 + 54 - ph, "#1b1630");
  }
  // Kazanan kupayı kaldırıyor.
  person(ox + 150, F3 + 37, "#7c6cf0", "#e8b04b", "#f1c7a3");
  r(ox + 148, F3 + 13, 1, 6, "#f1c7a3");
  r(ox + 159, F3 + 13, 1, 6, "#f1c7a3");
  trophy(ox + 150, F3 + 13, "#f6c453", 0);
  // Asılı flamalar.
  for (let i = 0; i < 9; i++) {
    const c = ["#e8566e", "#f6c453", "#5ec3e8"][i % 3];
    r(ox + 124 + i * 7, F3 + 4, 5, 2, c);
    r(ox + 125 + i * 7, F3 + 6, 3, 1, c);
  }
}

/* ================= KAT 2: Eğitim sınıfı ================= */

room(46, F2, 124, "roomTraining", [30, 94]);
{
  const ox = 46;
  // Beyaz tahta ve kod.
  r(ox + 6, F2 + 7, 58, 26, "#9aa0b8");
  r(ox + 7, F2 + 8, 56, 24, "#fbf8f1");
  const code = [
    [2, 18, "#7c6cf0"],
    [6, 26, "#4b7bd9"],
    [6, 14, "#e8566e"],
    [10, 22, "#3f8a52"],
    [6, 10, "#4b7bd9"],
    [2, 6, "#7c6cf0"],
  ] as const;
  code.forEach(([cx, cw, cc], i) => r(ox + 9 + cx, F2 + 10 + i * 3.5, cw, 1.5, cc));
  r(ox + 44, F2 + 14, 16, 12, "#e8566e", { o: 0.15 });
  r(ox + 46, F2 + 16, 12, 1, "#e8566e");
  r(ox + 46, F2 + 19, 8, 1, "#e8566e");
  r(ox + 6, F2 + 33, 58, 2, "#9aa0b8");
  // Eğitmen tahtayı gösteriyor.
  person(ox + 70, F2 + 52, "#f2b84b", "#2b1d16", "#c98f6b");
  r(ox + 64, F2 + 33, 6, 1, "#c98f6b");
  // Arkadan görülen öğrenciler ve sıralar.
  const students = [
    ["#4b7bd9", "#2b1d16"],
    ["#e8668e", "#e8b04b"],
    ["#6fcf97", "#6b3a2a"],
    ["#b18cf0", "#1d1d2b"],
    ["#f08a5d", "#b9572e"],
    ["#5ec3e8", "#2b1d16"],
  ] as const;
  students.forEach(([shirt, hair], i) => {
    const row = Math.floor(i / 3);
    const sx = ox + 84 + (i % 3) * 13 - row * 6;
    seatedBack(sx, F2 + 30 + row * 10, shirt, hair);
  });
  r(ox + 78, F2 + 41, 44, 2, "desk");
  r(ox + 72, F2 + 51, 50, 1, "desk");
  for (const lx of [ox + 86, ox + 99, ox + 112]) r(lx, F2 + 39, 6, 2, "#5ec3e8", { o: 0.7 });
}

/* ================= KAT 2: Foto stüdyosu (galeri) ================= */

room(172, F2, 90, "roomGallery", [45]);
{
  const ox = 172;
  // Fotoğraf duvarı.
  const photos = ["#ff9ec7", "#8fd3ff", "#ffd84d", "#7ee0a7", "#b9a6ff", "#f08a5d"];
  photos.forEach((c, i) => {
    const px = ox + 6 + (i % 3) * 15;
    const py = F2 + 10 + Math.floor(i / 3) * 15;
    r(px, py, 12, 13, "#fbf8f1");
    r(px + 1, py + 1, 10, 8, c);
    r(px + 2, py + 5, 6, 4, "#ffffff", { o: 0.35 });
    r(px + 5, py - 1, 2, 2, "#d6455e");
  });
  // Fotoğraf makinesi ve sehpa.
  r(ox + 58, F2 + 22, 12, 8, "#2c2f4d");
  r(ox + 55, F2 + 24, 4, 4, "#3a3d5c");
  r(ox + 56, F2 + 25, 2, 2, "#8fd3ff");
  r(ox + 66, F2 + 20, 3, 2, "#2c2f4d");
  r(ox + 67, F2 + 23, 2, 1, "#ff4f6d", { fx: "blink" });
  r(ox + 63, F2 + 30, 2, 22, "#3a3d5c");
  for (let i = 0; i < 5; i++) {
    r(ox + 62 - i * 2, F2 + 34 + i * 4, 2, 4, "#3a3d5c");
    r(ox + 64 + i * 2, F2 + 34 + i * 4, 2, 4, "#3a3d5c");
  }
  // Işık kutusu.
  r(ox + 76, F2 + 10, 10, 14, "#fbf8f1");
  r(ox + 77, F2 + 11, 8, 12, "#fff6dc");
  r(ox + 80, F2 + 24, 2, 28, "#3a3d5c");
  // Ara sıra patlayan flaş.
  r(ox, F2, 90, FLOOR_H, "#ffffff", { o: 0, fx: "flash" });
}

/* ================= KAT 2: Planlama odası (takvim ve görevler) ================= */

room(264, F2, 102, "roomPlanning", [50]);
{
  const ox = 264;
  // Mantar pano ve takvim.
  r(ox + 5, F2 + 7, 40, 28, "woodDark");
  r(ox + 7, F2 + 9, 36, 24, "cork");
  r(ox + 9, F2 + 11, 15, 15, "#fbf8f1");
  r(ox + 9, F2 + 11, 15, 3, "#e8566e");
  for (let cy = F2 + 15; cy < F2 + 25; cy += 3)
    for (let cx = ox + 10; cx < ox + 23; cx += 3) r(cx, cy, 2, 2, cy === F2 + 18 && cx === ox + 16 ? "#e8566e" : "#c9c3d8");
  for (const [nx, ny, nc] of [
    [ox + 27, F2 + 11, "#ffd84d"],
    [ox + 35, F2 + 12, "#7ee0a7"],
    [ox + 28, F2 + 22, "#ff9ec7"],
    [ox + 36, F2 + 24, "#8fd3ff"],
  ] as const) {
    r(nx, ny, 6, 6, nc);
    r(nx + 2, ny, 2, 1, "#d6455e");
  }
  // Kanban panosu: yapılacak / yapılıyor / bitti.
  r(ox + 50, F2 + 7, 46, 28, "#fbf8f1");
  r(ox + 50, F2 + 7, 46, 1, "#9aa0b8");
  const cols = ["#e8566e", "#f2b84b", "#6fcf97"];
  cols.forEach((c, i) => {
    const cx = ox + 52 + i * 15;
    r(cx, F2 + 9, 13, 2, c);
    const count = i === 2 ? 4 : 3 - i;
    for (let k = 0; k < count; k++) r(cx + 1, F2 + 13 + k * 5, 11, 4, c, { o: 0.35 });
    if (i < 2) r(cx + 14, F2 + 9, 1, 24, "#c9c3d8");
  });
  // Masa, dizüstü ve iki kişi.
  r(ox + 30, F2 + 40, 42, 2, "desk");
  r(ox + 32, F2 + 42, 2, 10, "deskFront");
  r(ox + 68, F2 + 42, 2, 10, "deskFront");
  r(ox + 44, F2 + 36, 10, 4, "#3a3d5c");
  r(ox + 45, F2 + 37, 8, 2, "#5ec3e8", { o: 0.8 });
  r(ox + 58, F2 + 37, 3, 3, "#fbf8f1");
  person(ox + 14, F2 + 52, "#4b7bd9", "#6b3a2a", "#f1c7a3");
  person(ox + 82, F2 + 52, "#e8668e", "#2b1d16", "#8d5a3f");
  r(ox + 76, F2 + 32, 6, 1, "#8d5a3f");
}

/* ================= KAT 1: Atari salonu (oyun vitrini) ================= */

room(46, F1, 74, "roomArcade", [36]);
{
  const ox = 46;
  // Neon şerit.
  r(ox + 2, F1 + 8, 70, 1, "#ff5fd2", { fx: "flicker" });
  r(ox + 2, F1 + 6, 70, 5, "#ff5fd2", { only: "n", o: 0.12 });
  const cabinets = [
    { x: ox + 4, body: "#5b3fd6", side: "#45309f", screen: "#2bd9c5" },
    { x: ox + 21, body: "#d6457a", side: "#a8335f", screen: "#ffcf4d" },
    { x: ox + 38, body: "#2f8fd6", side: "#2470a8", screen: "#9b7bff" },
  ];
  for (const c of cabinets) {
    const top = F1 + 14;
    r(c.x - 1, top + 6, 17, 32, c.side);
    r(c.x, top, 15, 38, c.body);
    r(c.x, top, 15, 5, "#1b1630");
    r(c.x + 2, top + 1, 11, 3, c.screen, { fx: "flicker" });
    r(c.x + 2, top + 7, 11, 10, "#0b0d1f");
    r(c.x + 3, top + 8, 9, 8, c.screen, { o: 0.22 });
    r(c.x + 3, top + 14, 9, 1, c.screen, { o: 0.8 });
    r(c.x + 4, top + 11, 2, 3, "#ffffff", { fx: "screen" });
    r(c.x + 9, top + 9, 2, 2, c.screen, { fx: "blink" });
    r(c.x - 1, top + 6, 17, 13, c.screen, { only: "n", o: 0.08, fx: "glow" });
    r(c.x - 1, top + 18, 17, 3, "#1b1630");
    r(c.x + 3, top + 17, 1, 1, "#e0e0e0");
    r(c.x + 2, top + 16, 3, 1, "#ff4f6d");
    r(c.x + 9, top + 19, 2, 1, "#ffd84d");
    r(c.x + 12, top + 19, 2, 1, "#5ee7f5");
    r(c.x + 5, top + 27, 5, 6, "#1b1630");
    r(c.x + 7, top + 29, 1, 1, "#ff4f6d", { fx: "blink" });
  }
  // Puf ve üstünde uyuyan kedi.
  blob(ox + 56, F1 + 42, 15, 10, "#8f6ad6");
  r(ox + 58, F1 + 44, 5, 2, "#ffffff", { o: 0.18 });
  r(ox + 58, F1 + 39, 9, 4, "#8b8fa8");
  r(ox + 65, F1 + 37, 3, 3, "#8b8fa8");
  r(ox + 65, F1 + 36, 1, 1, "#8b8fa8");
  r(ox + 67, F1 + 36, 1, 1, "#8b8fa8");
  r(ox + 56, F1 + 41, 3, 1, "#8b8fa8");
  r(ox + 66, F1 + 38, 1, 1, "#2c2f4d");
}

/* ================= KAT 1: Jam alanı ================= */

room(122, F1, 168, "roomJam", [30, 84, 138]);
{
  const ox = 122;
  // Tavandan sarkan renkli ampuller.
  const sag = [0, 1, 2, 2, 3, 3, 3, 2, 2, 1, 0];
  for (let i = 0; i < 54; i++) {
    const seg = i % 18;
    const dy = sag[Math.floor((seg / 18) * sag.length)];
    r(ox + 3 + i * 3, F1 + 7 + dy, 3, 1, "cord");
    if (i % 2 === 0) {
      r(ox + 4 + i * 3, F1 + 8 + dy, 1, 2, ["#ff7fe0", "#ffd84d", "#5ee7f5", "#7ee0a7"][i % 4], {
        fx: i % 4 === 0 ? "twinkle" : "twinkle2",
      });
    }
  }
  // Duvardaki büyük geri sayım ekranı.
  r(ox + 62, F1 + 13, 44, 18, "#1b1630");
  r(ox + 64, F1 + 15, 40, 14, "#0f1830");
  pixelText("47", ox + 67, F1 + 17, "#f6c453", 2);
  r(ox + 83, F1 + 19, 2, 2, "#f6c453", { fx: "blink" });
  r(ox + 83, F1 + 23, 2, 2, "#f6c453", { fx: "blink" });
  pixelText("59", ox + 87, F1 + 17, "#f6c453", 2);
  r(ox + 60, F1 + 11, 48, 22, "#f6c453", { only: "n", o: 0.06, fx: "glow" });
  // İki masa kümesi.
  for (const [dx, start] of [
    [6, 0],
    [112, 3],
  ] as const) {
    for (let k = 0; k < 3; k++) devAtMonitor(ox + dx + k * 17, F1 + 25, start + k);
    r(ox + dx - 2, F1 + 46, 53, 2, "desk");
    r(ox + dx - 2, F1 + 48, 2, 4, "deskFront");
    r(ox + dx + 49, F1 + 48, 2, 4, "deskFront");
  }
  // Ortada pizza kutuları, içecekler ve ayakta bir mentor.
  r(ox + 64, F1 + 44, 40, 2, "desk");
  r(ox + 66, F1 + 46, 2, 6, "deskFront");
  r(ox + 100, F1 + 46, 2, 6, "deskFront");
  r(ox + 68, F1 + 41, 14, 3, "#c9935e");
  r(ox + 68, F1 + 40, 14, 1, "#e8b77a");
  r(ox + 72, F1 + 41, 5, 1, "#e8566e");
  r(ox + 86, F1 + 39, 3, 5, "#5ee7f5");
  r(ox + 91, F1 + 39, 3, 5, "#7ee0a7");
  person(ox + 95, F1 + 52, "#f08a5d", "#1d1d2b", "#e5b38e");
}

/* ================= KAT 1: Başvuru lobisi ================= */

room(292, F1, 74, "roomLobby", [36]);
{
  const ox = 292;
  // "BAŞVURU" tabelası.
  r(ox + 6, F1 + 9, 33, 11, "#1b1630");
  pixelText("BAŞVURU", ox + 9, F1 + 12, "#7ee0a7");
  r(ox + 4, F1 + 7, 37, 15, "#7ee0a7", { only: "n", o: 0.08, fx: "glow" });
  // Danışma bankosu ve görevli.
  r(ox + 12, F1 + 27, 6, 6, "#f1c7a3");
  r(ox + 11, F1 + 26, 8, 3, "#6b3a2a");
  r(ox + 11, F1 + 33, 8, 5, "#7c6cf0");
  r(ox + 4, F1 + 38, 30, 3, "desk");
  r(ox + 4, F1 + 41, 30, 11, "#5b3fd6");
  r(ox + 4, F1 + 41, 30, 1, "#a99bff");
  r(ox + 24, F1 + 34, 8, 4, "#3a3d5c");
  r(ox + 25, F1 + 35, 6, 2, "#5ec3e8", { o: 0.8 });
  // Giriş kapısı (sağ dış duvarda) ve paspas.
  r(ox + 60, F1 + 18, 12, 34, "#8fd3ff", { o: 0.45 });
  r(ox + 60, F1 + 18, 12, 1, "#3a3d5c");
  r(ox + 60, F1 + 18, 1, 34, "#3a3d5c");
  r(ox + 65, F1 + 18, 1, 34, "#3a3d5c");
  r(ox + 52, F1 + 51, 16, 1, "#e8566e");
  // Bekleme bankı ve bitki.
  r(ox + 40, F1 + 44, 14, 2, "wood");
  r(ox + 41, F1 + 46, 2, 6, "woodDark");
  r(ox + 51, F1 + 46, 2, 6, "woodDark");
  plant(ox + 38, F1 + 52, 3);
  // Başvurmaya gelen öğrenci (kapı ile banko arasında yürür).
  person(ox + 52, F1 + 52, "#e8668e", "#2b1d16", "#e5b38e", { fx: "walk" });
  r(ox + 51, F1 + 36, 4, 6, "#fbf8f1", { fx: "walk" });
}

// Giriş basamağı.
r(366, 207, 4, 5, "slab");

export const SCENE_SHAPES: readonly Shape[] = shapes;
