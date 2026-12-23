// Voksel modeller: stüdyodaki piksel insanların 3 boyutlu hâli, stüdyonun kedisi, sahne diski ve ödül kupası.
// Birim küptür; y yukarı, +z öne bakar. Karakterin ayakları y = 0'dadır (oturanda kalça y = 0).

import { Part } from "./engine";

export type CharacterRole = "PROGRAMMER" | "DESIGNER";

interface Outfit {
  hoodie: string;
  hoodieDark: string;
  hair: string;
  hairLight: string;
  skin: string;
  accent: string;
}

const OUTFITS: Record<CharacterRole, Outfit> = {
  PROGRAMMER: { hoodie: "#7c6cf0", hoodieDark: "#5b4fc0", hair: "#2b1d3a", hairLight: "#43305a", skin: "#e5b38e", accent: "#bef264" },
  DESIGNER: { hoodie: "#e8668e", hoodieDark: "#c24a72", hair: "#b9572e", hairLight: "#d9743f", skin: "#f1c7a3", accent: "#5ee7f5" },
};
const INK = "#1b1630";
const PANTS = "#3f4378";
const METAL = "#cfcbe6";

export interface Character {
  model: Part;
  head: Part;
  leftArm: Part;
  rightArm: Part;
  /** Oturan karakterin dizden aşağısı; sallanır. */
  shins: Part[];
  setBlink(closed: boolean): void;
}

function buildHead(role: CharacterRole, o: Outfit): Part {
  const head = new Part([0, 11, 0]);
  head.box(-5, 0, -4, 10, 9, 9, o.skin);
  head.box(-5, 8, -5, 10, 3, 10, o.hair).box(-6, 4, -5, 1, 6, 6, o.hair).box(5, 4, -5, 1, 6, 6, o.hair).box(-5, 1, -5, 10, 8, 2, o.hair);
  head.box(-5, 7, 5, 4, 3, 1, o.hair).box(-1, 8, 5, 6, 2, 1, o.hair).box(2, 7, 5, 2, 1, 1, o.hair);
  head.box(-4, 10, -3, 7, 1, 6, o.hairLight).box(-3, 9, 5, 2, 1, 1, o.hairLight);
  // Yanaklar ve gülümseme.
  head.dot(-4, 2, 4, "#f08a8a").dot(4, 2, 4, "#f08a8a");
  head.box(-1, 1, 4, 2, 1, 1, "#a8483f").dot(-2, 2, 4, "#a8483f").dot(1, 2, 4, "#a8483f");
  if (role === "PROGRAMMER") {
    // Kulaklık.
    const band = "#2f2b52";
    head.box(-7, 11, -1, 14, 1, 2, band).box(-7, 7, -1, 1, 4, 2, band).box(6, 7, -1, 1, 4, 2, band);
    head.box(-8, 2, -2, 2, 5, 4, o.accent).box(6, 2, -2, 2, 5, 4, o.accent).box(-9, 3, -1, 1, 3, 2, band).box(8, 3, -1, 1, 3, 2, band);
  } else {
    // Bere ve uzun saç.
    head.box(-7, 10, -6, 13, 1, 12, "#7c6cf0").box(-6, 11, -5, 12, 2, 10, "#7c6cf0").box(-4, 13, -3, 7, 1, 6, "#a99bff").dot(-1, 14, 0, "#a99bff");
    head.box(-6, -2, -5, 3, 7, 3, o.hair).box(3, -2, -5, 3, 7, 3, o.hair);
  }
  return head;
}

function paintEyes(head: Part, skin: string, closed: boolean) {
  for (const x of [-3, 2]) {
    head.box(x, 3, 4, 2, 3, 1, closed ? skin : INK);
    if (closed) head.box(x, 3, 4, 2, 1, 1, INK);
    else head.dot(x, 5, 4, "#ffffff", true);
  }
}

/** Sırttaki "GJ" yazısı: karakter çevrilince görünür. */
function printBack(body: Part, color: string) {
  const letters: [string[], number][] = [
    [["111", "100", "101", "101", "111"], 3],
    [["011", "001", "001", "101", "111"], -1],
  ];
  for (const [rows, left] of letters) {
    rows.forEach((row, y) => [...row].forEach((bit, x) => bit === "1" && body.dot(left - x, 6 - y, -3, color, true)));
  }
}

function laptop(): Part {
  const base = new Part([0, 2.4, 9]).box(-6, 0, -4, 12, 1, 8, METAL);
  for (let x = 0; x < 5; x++) for (let z = 0; z < 3; z++) base.dot(-5 + x * 2 + (z % 2), 0, -3 + z * 2, "#6c6790");
  const lid = new Part([0, 1, 4]).box(-6, 0, 0, 12, 8, 1, METAL).box(-5, 1, -1, 10, 6, 1, "#0f1830", true);
  lid.rx = 0.18;
  // Ekrandaki kod satırları; karakter yandan bakınca görünür.
  lid.box(1, 5, -1, 4, 1, 1, "#6fcf97", true).box(-2, 4, -1, 6, 1, 1, "#b18cf0", true);
  lid.box(2, 3, -1, 3, 1, 1, "#5ec3e8", true).box(-2, 2, -1, 5, 1, 1, "#f2b84b", true);
  lid.box(-1, 3, 0, 2, 2, 1, "#bef264", true);
  return base.add(lid);
}

function brush(): Part {
  return new Part([0.5, -10, 0])
    .box(-1, -7, -1, 2, 11, 2, "#8a5a2b")
    .box(-1, -9, -1, 2, 2, 2, METAL)
    .box(-2, -13, -2, 4, 4, 4, "#bef264")
    .box(-1, -14, -1, 2, 1, 2, "#bef264");
}

function palette(): Part {
  const tray = new Part([1, -9, 1]).box(-3, 0, -1, 11, 1, 9, "#f0ddb8");
  tray.rx = 1.2;
  const paints: [string, number, number][] = [["#ff7fe0", -2, 1], ["#5ee7f5", 1, 0], ["#f6c453", 4, 1], ["#bef264", 6, 4], ["#a99bff", -1, 5]];
  for (const [color, x, z] of paints) tray.box(x, 1, z, 2, 1, 2, color, true);
  return tray;
}

export function buildCharacter(role: CharacterRole, pose: "standing" | "sitting"): Character {
  const o = OUTFITS[role];
  const sitting = pose === "sitting";
  const model = new Part();
  const shins: Part[] = [];

  const body = new Part([0, sitting ? 0 : 10, 0]).box(-5, 0, -3, 10, 11, 6, o.hoodie).box(-5, 0, -3, 10, 1, 6, o.hoodieDark);
  for (const x of [-5, 4]) for (let z = -3; z < 3; z++) body.erase(x, 10, z); // Omuzlar yuvarlatılır.
  body.box(-4, 8, -5, 8, 3, 2, o.hoodieDark).box(-3, 2, 3, 6, 3, 1, o.hoodieDark); // Kapüşon ve cep.
  body.box(-2, 7, 3, 1, 3, 1, o.accent).box(1, 6, 3, 1, 4, 1, o.accent); // Bağcıklar.
  printBack(body, o.accent);

  const head = buildHead(role, o);
  paintEyes(head, o.skin, false);

  const arm = (x: number) =>
    new Part([x, 10, 0]).box(-1, -8, -2, 3, 9, 4, o.hoodie).box(-1, -8, -2, 3, 1, 4, o.hoodieDark).box(-1, -10, -2, 3, 2, 4, o.skin);
  const leftArm = arm(-7);
  const rightArm = arm(6);
  body.add(head, leftArm, rightArm);
  model.add(body);

  if (!sitting && role === "PROGRAMMER") {
    leftArm.rx = rightArm.rx = -1.15;
    leftArm.rz = 0.12;
    rightArm.rz = -0.12;
    body.add(laptop());
  } else if (!sitting) {
    rightArm.rz = 2.45;
    rightArm.add(brush());
    leftArm.rx = -1.2;
    leftArm.rz = 0.25;
    leftArm.add(palette());
  }

  for (const x of [-5, 1]) {
    if (sitting) {
      const shin = new Part([0, 2, 6]).box(x, -6, -2, 4, 6, 4, PANTS).box(x, -8, -2, 4, 2, 6, "#eeecf9").box(x, -9, -2, 4, 1, 6, o.accent);
      shins.push(shin);
      model.add(new Part().box(x, 0, -2, 4, 4, 9, PANTS).add(shin));
    } else {
      model.add(new Part().box(x, 2, -2, 4, 8, 4, PANTS).box(x, 1, -2, 4, 2, 6, "#eeecf9").box(x, 0, -2, 4, 1, 6, o.accent));
    }
  }

  let blinking = false;
  return {
    model,
    head,
    leftArm,
    rightArm,
    shins,
    setBlink(closed) {
      if (closed === blinking) return;
      blinking = closed;
      paintEyes(head, o.skin, closed);
    },
  };
}

export function buildCat(): Part {
  const [fur, light, dark] = ["#8f8fa8", "#a5a5bd", "#77778f"];
  return new Part()
    .box(-2, 0, -4, 5, 6, 6, fur)
    .box(-1, 0, 2, 1, 4, 1, fur)
    .box(1, 0, 2, 1, 4, 1, fur)
    .box(-3, 5, -1, 7, 5, 5, light)
    .box(-3, 10, 1, 2, 2, 1, fur)
    .box(2, 10, 1, 2, 2, 1, fur)
    .dot(-2, 7, 3, INK)
    .dot(2, 7, 3, INK)
    .dot(0, 6, 3, "#ff9fb5")
    .box(4, 0, -5, 5, 1, 2, dark)
    .box(8, 1, -5, 1, 3, 2, dark);
}

/** Karakterin üzerinde durduğu, kenarı parlayan disk. */
export function buildDisc(radius: number): Part {
  const disc = new Part();
  for (let x = -radius; x <= radius; x++) {
    for (let z = -radius; z <= radius; z++) {
      const distance = Math.hypot(x, z);
      if (distance > radius + 0.3) continue;
      const edge = distance > radius - 1.6;
      disc.dot(x, -1, z, (x + z) % 2 ? "#2d2a55" : "#332f60");
      // Altta kalan iç küpler hiç görünmez; yalnızca kenar halkası eklenir.
      if (edge) disc.dot(x, -2, z, "#bef264", true).dot(x, -3, z, "#1f1d40");
    }
  }
  return disc;
}

export function buildTrophy(): Part {
  const [gold, bright, deep] = ["#f6c453", "#ffe08a", "#c98a1f"];
  const trophy = new Part();
  // Alttan üste her katın yarıçapı: ahşap taban, sap, kâse.
  [7, 7, 6, 3, 2, 2, 3, 5, 7, 8, 8, 9, 9, 9, 9].forEach((radius, y) => {
    for (let x = -radius; x <= radius; x++) {
      for (let z = -radius; z <= radius; z++) {
        const distance = Math.hypot(x, z);
        if (distance > radius + 0.2 || (y > 11 && distance < radius - 1.2)) continue;
        trophy.dot(x, y, z, y < 2 ? "#5b3a20" : y === 2 ? deep : y >= 13 ? bright : gold);
      }
    }
  });
  for (const [x, y, h] of [[10, 12, 2], [11, 12, 2], [12, 9, 4], [11, 8, 2], [10, 7, 2]]) {
    trophy.box(x, y, -1, 1, h, 2, bright).box(-x, y, -1, 1, h, 2, bright);
  }
  // Önde ve arkada yıldız: dönerken iki yüzde de görünür.
  ["0001000", "0011100", "1111111", "0111110", "0110110"].forEach((row, y) =>
    [...row].forEach((bit, x) => {
      if (bit === "1") trophy.dot(x - 3, 12 - y, 9, "#fffbe6", true).dot(x - 3, 12 - y, -9, "#fffbe6", true);
    }),
  );
  return trophy;
}
