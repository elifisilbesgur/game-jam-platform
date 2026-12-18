// Ana sayfadaki piksel stüdyonun çizimi. Sahne 320×144 "piksellik" bir ızgaradır;
// her şekil bir dikdörtgendir ve SVG'de crispEdges ile keskin çizilir.
//
// Renkler iki türlüdür:
// - "#rrggbb": sabit renk (ekranlar, neon, kupa gibi gündüz de gece de aynı kalanlar),
// - "wall" gibi bir ad: --sc-wall CSS değişkeni; gündüz/gece paleti globals.css'tedir.
//
// "only" alanı şeklin yalnızca gündüz (d) ya da gece (n) görünmesini sağlar;
// "fx" alanı yanıp sönme gibi animasyon sınıfıdır (hareket azaltma tercihinde kapanır).

export const SCENE_W = 320;
export const SCENE_H = 144;

export type Fx = "twinkle" | "twinkle2" | "blink" | "flicker" | "glow" | "screen";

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

/** Tıklanabilir bölgeler (sahne koordinatlarında). Bağlantılar studio-scene.tsx'te verilir. */
/** label: etiketin bölgenin üstünde mi altında mı duracağı (komşu etiketler çakışmasın diye). */
export const HOTSPOT_AREAS = {
  archive: { x: 4, y: 22, w: 42, h: 90, label: "top" },
  gallery: { x: 50, y: 14, w: 64, h: 22, label: "bottom" },
  arcade: { x: 52, y: 54, w: 62, h: 58, label: "top" },
  desks: { x: 122, y: 70, w: 86, h: 42, label: "top" },
  neon: { x: 214, y: 10, w: 48, h: 20, label: "bottom" },
  board: { x: 214, y: 32, w: 46, h: 38, label: "bottom" },
  trophies: { x: 266, y: 32, w: 48, h: 80, label: "top" },
} as const;

export type HotspotId = keyof typeof HOTSPOT_AREAS;

const shapes: Shape[] = [];

function r(x: number, y: number, w: number, h: number, f: string, extra: Partial<Shape> = {}) {
  shapes.push({ x, y, w, h, f, ...extra });
}

/** Köşeleri bir piksel kırpılmış dikdörtgen (piksel sanatında yuvarlak görünüm). */
function blob(x: number, y: number, w: number, h: number, f: string, extra: Partial<Shape> = {}) {
  r(x + 1, y, w - 2, h, f, extra);
  r(x, y + 1, w, h - 2, f, extra);
}

/** Tekrarlanabilir sözde rastgele sayı (sahne her çizimde aynı kalsın). */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

// 3×5 piksel yazı tipi (yalnızca neon tabelada gereken harfler).
const GLYPHS: Record<string, string[]> = {
  G: ["111", "100", "101", "101", "111"],
  A: ["010", "101", "111", "101", "101"],
  M: ["10001", "11011", "10101", "10001", "10001"],
  E: ["111", "100", "110", "100", "111"],
  J: ["001", "001", "001", "101", "111"],
  " ": ["000", "000", "000", "000", "000"],
};

function pixelText(text: string, x: number, y: number, f: string, extra: Partial<Shape> = {}) {
  let cx = x;
  for (const ch of text) {
    const g = GLYPHS[ch] ?? GLYPHS[" "];
    g.forEach((row, gy) =>
      [...row].forEach((bit, gx) => {
        if (bit === "1") r(cx + gx, y + gy, 1, 1, f, extra);
      }),
    );
    cx += ch === " " ? 3 : g[0].length + 1;
  }
}

/* ---------------- Oda: duvar, tavan, sütunlar, zemin ---------------- */

r(0, 0, SCENE_W, 112, "wall");

// Tuğla derzleri (pencere bölgesi hariç).
for (let y = 12; y < 110; y += 6) {
  for (const [from, to] of [
    [0, 116],
    [212, SCENE_W],
  ] as const) {
    r(from, y, to - from, 1, "brick");
    const offset = (y / 6) % 2 === 0 ? 0 : 8;
    for (let x = from + offset; x < to; x += 16) r(x, y + 1, 1, 5, "brick");
  }
}

// Tavan kirişi ve çatı penceresi şeridi.
r(0, 0, SCENE_W, 9, "beam");
r(0, 9, SCENE_W, 1, "beamShade");
for (let x = 120; x < 208; x += 22) r(x, 1, 18, 6, "sky");
for (let x = 0; x < SCENE_W; x += 22) r(x, 0, 2, 9, "beamShade");

// Sütunlar.
for (const x of [116, 208]) {
  r(x, 10, 4, 100, "column");
  r(x + 3, 10, 1, 100, "beamShade");
}

// Zemin: tahta döşeme.
r(0, 110, SCENE_W, 2, "baseboard");
r(0, 112, SCENE_W, 32, "floor");
const plank = seeded(7);
for (let y = 117; y < SCENE_H; y += 5) {
  r(0, y, SCENE_W, 1, "floorLine");
  for (let x = Math.floor(plank() * 30); x < SCENE_W; x += 26 + Math.floor(plank() * 18)) r(x, y - 4, 1, 4, "floorLine");
}

/* ---------------- Pencere ve kampüs manzarası ---------------- */

r(122, 12, 84, 62, "frame");
const panes = [124, 151, 178];
for (const px of panes) {
  r(px, 14, 25, 58, "sky");
  r(px, 52, 25, 20, "skyLow");
}

// Gündüz: güneş ve bulutlar. Gece: ay ve yıldızlar.
blob(186, 19, 7, 7, "#ffd76a", { only: "d" });
blob(130, 22, 10, 3, "#ffffff", { only: "d", o: 0.9 });
blob(156, 28, 13, 3, "#ffffff", { only: "d", o: 0.8 });
blob(186, 33, 9, 3, "#ffffff", { only: "d", o: 0.85 });
blob(188, 18, 6, 6, "#f4efd2", { only: "n" });
r(190, 19, 2, 2, "#d9d2b0", { only: "n" });
const star = seeded(21);
for (let i = 0; i < 26; i++) {
  const pane = panes[i % 3];
  r(pane + 1 + Math.floor(star() * 23), 15 + Math.floor(star() * 34), 1, 1, "#ffffff", {
    only: "n",
    fx: i % 2 === 0 ? "twinkle" : "twinkle2",
  });
}

// Uzaktaki ağaçlar ve kampüs binaları.
const tree = seeded(3);
for (let x = 124; x < 204; x += 5) blob(x, 58 - Math.floor(tree() * 4), 7, 10, "tree");
const buildings = [
  [126, 50, 14, 22],
  [142, 56, 10, 16],
  [155, 46, 18, 26],
  [176, 54, 9, 18],
  [187, 49, 15, 23],
] as const;
const lit = seeded(11);
for (const [bx, by, bw, bh] of buildings) {
  r(bx, by, bw, bh, "bldg");
  r(bx, by, bw, 1, "bldgTop");
  for (let wy = by + 3; wy < by + bh - 2; wy += 4) {
    for (let wx = bx + 2; wx < bx + bw - 2; wx += 4) {
      r(wx, wy, 2, 2, "bldgWin", { only: "d" });
      if (lit() > 0.45) r(wx, wy, 2, 2, "#ffd27a", { only: "n" });
    }
  }
}

// Pencere kayıtları ve denizlik.
for (const x of [149, 176]) r(x, 14, 2, 58, "frame");
r(124, 33, 80, 1, "frame");
r(124, 52, 80, 1, "frame");
r(120, 74, 88, 3, "wood");
r(120, 77, 88, 1, "woodDark");

/* ---------------- Tavan lambaları ---------------- */

for (const lx of [32, 84, 238, 290]) {
  r(lx, 10, 1, 9, "cord");
  r(lx - 6, 19, 13, 3, "lampShade");
  r(lx - 5, 22, 11, 1, "#ffe9a8");
  // Gece: aşağı doğru genişleyip sönümlenen ışık konisi (üst üste binmeyen 2 px'lik şeritler).
  for (let i = 0; i < 26; i++) {
    const half = 5 + Math.floor(i * 0.9);
    const o = Math.round(0.1 * (1 - i / 26) * 1000) / 1000;
    r(lx - half, 23 + i * 2, half * 2 + 1, 2, "#ffe9a8", { only: "n", o });
  }
}

/* ---------------- Sol: arşiv kitaplığı ---------------- */

r(6, 30, 38, 80, "woodDark");
r(8, 32, 34, 76, "shelfBack");
const bookColors = ["#7c6cf0", "#e8668e", "#5ec3e8", "#f2b84b", "#6fcf97", "#b18cf0", "#f08a5d", "#4b7bd9"];
const book = seeded(5);
for (const shelfY of [48, 64, 80]) {
  r(8, shelfY, 34, 2, "wood");
  let bx = 9;
  while (bx < 40) {
    const bw = 2 + Math.floor(book() * 2);
    const bh = 9 + Math.floor(book() * 5);
    if (bx + bw > 41) break;
    const c = bookColors[Math.floor(book() * bookColors.length)];
    r(bx, shelfY - bh, bw, bh, c);
    r(bx, shelfY - bh + 2, bw, 1, "#ffffff", { o: 0.35 });
    bx += bw + (book() > 0.8 ? 2 : 0);
  }
}
// En üst raf: dosya kutuları; alt raf: arşiv kutuları.
r(8, 96, 34, 2, "wood");
for (const [x, c] of [
  [10, "#c9935e"],
  [21, "#b9834f"],
  [32, "#c9935e"],
] as const) {
  r(x, 84, 9, 12, c);
  r(x + 2, 87, 5, 2, "#f4e6d0");
  r(x, 99, 9, 9, c);
  r(x + 2, 101, 5, 2, "#f4e6d0");
}
r(10, 24, 30, 6, "woodDark");
r(12, 25, 26, 4, "#e8dcc4");
r(14, 26, 22, 1, "#8b7a5c");
r(14, 28, 14, 1, "#8b7a5c");

/* ---------------- Sol üst: galeri fotoğraf ipi ---------------- */

const sag = [0, 0, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 2, 2, 2, 1, 1, 0, 0];
sag.forEach((dy, i) => r(52 + i * 3, 18 + dy, 3, 1, "cord"));
const photos = ["#ff9ec7", "#8fd3ff", "#ffd84d", "#7ee0a7", "#b9a6ff"];
photos.forEach((c, i) => {
  const x = 56 + i * 11;
  const y = 19 + (sag[Math.min(sag.length - 1, Math.round((x - 52) / 3))] ?? 0);
  r(x + 3, y, 2, 2, "#d6455e");
  r(x, y + 2, 8, 10, "#fbf8f1");
  r(x + 1, y + 3, 6, 6, c);
  r(x + 2, y + 6, 4, 3, "#ffffff", { o: 0.4 });
});

/* ---------------- Atari makineleri (oyun vitrini) ---------------- */

const cabinets = [
  { x: 55, body: "#5b3fd6", side: "#45309f", screen: "#2bd9c5" },
  { x: 75, body: "#d6457a", side: "#a8335f", screen: "#ffcf4d" },
  { x: 95, body: "#2f8fd6", side: "#2470a8", screen: "#9b7bff" },
];
for (const c of cabinets) {
  r(c.x - 1, 64, 20, 48, c.side);
  r(c.x, 56, 18, 56, c.body);
  r(c.x, 56, 18, 7, "#1b1630");
  r(c.x + 2, 58, 14, 3, c.screen, { fx: "flicker" });
  r(c.x + 2, 65, 14, 13, "#0b0d1f");
  r(c.x + 3, 66, 12, 11, c.screen, { o: 0.22 });
  // Ekrandaki küçük oyun: oyuncu, düşman ve zemin.
  r(c.x + 4, 74, 10, 1, c.screen, { o: 0.8 });
  r(c.x + 5, 71, 2, 3, "#ffffff", { fx: "screen" });
  r(c.x + 11, 68, 2, 2, c.screen, { fx: "blink" });
  r(c.x - 1, 64, 20, 16, c.screen, { only: "n", o: 0.07, fx: "glow" });
  // Kumanda paneli.
  r(c.x - 1, 80, 20, 4, "#1b1630");
  r(c.x + 3, 78, 1, 2, "#e0e0e0");
  r(c.x + 2, 77, 3, 1, "#ff4f6d");
  r(c.x + 10, 81, 2, 1, "#ffd84d");
  r(c.x + 13, 81, 2, 1, "#5ee7f5");
  // Para kapağı ve yan şerit.
  r(c.x + 6, 94, 6, 8, "#1b1630");
  r(c.x + 8, 96, 2, 1, "#ff4f6d", { fx: "blink" });
  r(c.x + 1, 86, 16, 1, "#ffffff", { o: 0.25 });
}

/* ---------------- Orta: geliştirici masaları ---------------- */

const hair = ["#2b1d16", "#e8b04b", "#6b3a2a", "#1d1d2b"];
const skin = ["#f1c7a3", "#c98f6b", "#e5b38e", "#8d5a3f"];
const monitors = [128, 148, 168, 188];
monitors.forEach((mx, i) => {
  // Monitörün arkasından görünen geliştirici.
  r(mx + 5, 74, 6, 7, skin[i]);
  r(mx + 4, 73, 8, 3, hair[i]);
  if (i === 1) {
    r(mx + 3, 75, 1, 4, "#7c6cf0");
    r(mx + 12, 75, 1, 4, "#7c6cf0");
    r(mx + 4, 72, 8, 1, "#7c6cf0");
  }
  r(mx + 2, 80, 12, 3, i % 2 === 0 ? "#4b7bd9" : "#e8668e");
  // Monitör.
  r(mx - 1, 81, 18, 12, "#20223a");
  r(mx, 82, 16, 9, "#0f1830");
  const lines = [
    [1, 6, "#6fcf97"],
    [3, 9, "#b18cf0"],
    [1, 4, "#5ec3e8"],
    [3, 7, "#f2b84b"],
  ] as const;
  lines.forEach(([lx, lw, lc], li) => r(mx + lx + ((i + li) % 2), 83 + li * 2, Math.max(2, lw - ((i * li) % 3)), 1, lc));
  r(mx + 11, 89, 2, 1, "#ffffff", { fx: "blink" });
  r(mx - 2, 81, 20, 14, "#5ec3e8", { only: "n", o: 0.05, fx: "glow" });
  r(mx + 7, 93, 2, 2, "#20223a");
  r(mx + 3, 95, 10, 1, "#3a3d5c");
});
r(122, 94, 86, 2, "desk");
r(122, 96, 86, 5, "deskFront");
r(122, 96, 86, 1, "woodDark");
r(124, 101, 3, 11, "deskFront");
r(203, 101, 3, 11, "deskFront");
// Masadaki küçük şeyler: kupa, pizza kutusu, masa lambası.
r(145, 91, 3, 3, "#fbf8f1");
r(148, 92, 1, 1, "#fbf8f1");
r(206, 88, 2, 6, "#3a3d5c");
r(201, 86, 6, 2, "#3a3d5c");
r(200, 88, 4, 1, "#ffe9a8");
r(124, 90, 3, 4, "#f2b84b");

/* ---------------- Sağ üst: neon tabela ---------------- */

r(216, 13, 44, 14, "#1a1530");
r(217, 14, 42, 12, "#231c3d");
r(214, 11, 48, 18, "#ff5fd2", { only: "n", o: 0.1, fx: "glow" });
pixelText("GAME JAM", 220, 17, "#ff7fe0", { fx: "flicker" });
r(219, 23, 38, 1, "#5ee7f5", { o: 0.8 });

/* ---------------- Sağ: mantar pano (takvim ve program) ---------------- */

r(216, 34, 42, 32, "woodDark");
r(218, 36, 38, 28, "cork");
// Takvim yaprağı.
r(220, 38, 14, 15, "#fbf8f1");
r(220, 38, 14, 3, "#e8566e");
for (let cy = 42; cy < 52; cy += 3) for (let cx = 221; cx < 233; cx += 3) r(cx, cy, 2, 2, cy === 45 && cx === 227 ? "#e8566e" : "#c9c3d8");
// Program kâğıdı.
r(238, 38, 15, 19, "#fbf8f1");
for (let ly = 41; ly < 56; ly += 3) r(240, ly, 4 + ((ly * 7) % 9), 1, "#9aa0b8");
// Yapışkan notlar ve iğneler.
for (const [nx, ny, nc] of [
  [222, 56, "#ffd84d"],
  [229, 57, "#7ee0a7"],
  [246, 58, "#ff9ec7"],
  [252, 39, "#8fd3ff"],
] as const) {
  r(nx, ny, 6, 6, nc);
  r(nx + 2, ny, 2, 1, "#d6455e");
}

// Panoya bakan iki kişi.
function person(px: number, shirt: string, hairC: string, skinC: string) {
  r(px + 1, 82, 6, 6, skinC);
  r(px, 81, 8, 3, hairC);
  r(px, 88, 8, 11, shirt);
  r(px - 1, 89, 1, 7, shirt);
  r(px + 8, 89, 1, 7, shirt);
  r(px + 1, 99, 2, 11, "#2c2f4d");
  r(px + 5, 99, 2, 11, "#2c2f4d");
  r(px, 110, 3, 1, "#1b1630");
  r(px + 5, 110, 3, 1, "#1b1630");
}
person(224, "#4b7bd9", "#2b1d16", "#e5b38e");
person(244, "#e8668e", "#6b3a2a", "#c98f6b");
r(232, 86, 4, 1, "#e5b38e");

/* ---------------- Sağ: ödül dolabı ---------------- */

r(268, 34, 44, 76, "woodDark");
r(271, 37, 38, 58, "glass");
r(272, 38, 1, 56, "#ffffff", { o: 0.25 });
r(290, 37, 1, 58, "woodDark");
for (const sy of [56, 76]) r(271, sy, 38, 2, "wood");
r(271, 93, 38, 2, "wood");
r(271, 95, 38, 12, "wood");
r(289, 95, 1, 12, "woodDark");
r(286, 100, 2, 2, "#f2b84b");
r(292, 100, 2, 2, "#f2b84b");

function trophy(tx: number, base: number, c: string, size = 1) {
  const w = 5 + size;
  r(tx, base - 8 - size, w, 4 + size, c);
  r(tx - 1, base - 7 - size, 1, 2, c);
  r(tx + w, base - 7 - size, 1, 2, c);
  r(tx + Math.floor(w / 2) - 1, base - 4, 2, 2, c);
  r(tx, base - 2, w, 2, "#8a5a2b");
  r(tx + 1, base - 8 - size, 1, 2, "#ffffff", { o: 0.6 });
}
trophy(276, 56, "#f6c453", 2);
trophy(295, 56, "#d9dde8", 1);
trophy(275, 76, "#cd8a4c", 0);
trophy(284, 76, "#f6c453", 0);
// Madalyalar ve sertifika.
for (const [mx, mc] of [
  [295, "#f6c453"],
  [302, "#d9dde8"],
] as const) {
  r(mx, 63, 1, 6, "#e8566e");
  r(mx + 2, 63, 1, 6, "#4b7bd9");
  blob(mx - 1, 68, 5, 5, mc);
}
r(276, 81, 12, 10, "#fbf8f1");
r(277, 82, 10, 1, "#c9a24a");
r(278, 85, 8, 1, "#9aa0b8");
r(281, 88, 3, 2, "#e8566e");
r(294, 82, 11, 9, "#fbf8f1");
r(295, 83, 9, 1, "#c9a24a");
r(296, 86, 7, 1, "#9aa0b8");
r(268, 28, 44, 6, "woodDark");
r(270, 29, 40, 4, "#f6c453", { o: 0.85 });
r(272, 30, 36, 2, "#8a5a2b", { o: 0.35 });

/* ---------------- Ön plan: bitkiler, kanepe ve kedi, puflar ---------------- */

function plant(px: number, tall: number) {
  r(px, 102, 8, 8, "pot");
  r(px, 102, 8, 1, "potShade");
  const leaf = seeded(px);
  for (let i = 0; i < tall; i++) {
    const lx = px + 1 + Math.floor(leaf() * 6) - 2;
    const ly = 102 - 3 - i * 3;
    r(lx, ly, 3 + Math.floor(leaf() * 3), 2, i % 2 === 0 ? "leaf" : "leafDark");
  }
  r(px + 3, 102 - tall * 3, 1, tall * 3, "leafDark");
}
plant(46, 7);
plant(260, 6);
plant(112, 4);

// Kanepe ve üzerinde uyuyan kedi.
r(14, 118, 40, 14, "sofaShade");
r(16, 114, 36, 8, "sofa");
r(12, 118, 6, 14, "sofa");
r(50, 118, 6, 14, "sofa");
r(18, 122, 32, 6, "sofa");
r(33, 122, 1, 6, "sofaShade");
r(16, 132, 2, 2, "woodDark");
r(50, 132, 2, 2, "woodDark");
r(22, 117, 9, 4, "#8b8fa8");
r(29, 115, 3, 3, "#8b8fa8");
r(29, 114, 1, 1, "#8b8fa8");
r(31, 114, 1, 1, "#8b8fa8");
r(20, 119, 3, 1, "#8b8fa8");
r(30, 116, 1, 1, "#2c2f4d");

// Masanın önündeki halı.
r(130, 128, 72, 10, "rug");
r(132, 130, 68, 6, "rugInner");

// Puflar ve pizza kutusu.
blob(270, 122, 16, 13, "#8f6ad6");
r(272, 124, 6, 3, "#ffffff", { o: 0.18 });
blob(288, 126, 15, 10, "#e8668e");
r(290, 128, 5, 2, "#ffffff", { o: 0.18 });
r(236, 130, 14, 3, "#c9935e");
r(236, 129, 14, 1, "#e8b77a");
r(240, 130, 5, 1, "#e8566e");

export const SCENE_SHAPES: readonly Shape[] = shapes;
