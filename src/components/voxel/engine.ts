// Küçük voksel (küp piksel) çizicisi: 3 boyutlu karakterler ve kupa bununla canvas'a çizilir.
// Hazır 3B kütüphanesi kullanılmaz. Model, kendi dönüş noktası olan parçalardan oluşan bir ağaçtır;
// yalnızca dışarıdan görünen küp yüzleri çizilir ve yüzler arkadan öne sıralanır.

type Vec3 = readonly [number, number, number];
/** 3×3 dönüş ve öteleme. */
type Matrix = readonly number[];

/** Yüz yönleri: +x, -x, +y, -y, +z (öne bakan), -z. */
const NORMALS: readonly Vec3[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

interface Face {
  /** Yüzün merkezi. */
  c: Vec3;
  color: string;
  /** Işıktan etkilenmez, hep parlak görünür. */
  glow: boolean;
}

const key = (x: number, y: number, z: number) => `${x},${y},${z}`;

export class Part {
  rx = 0;
  ry = 0;
  rz = 0;
  pivot: [number, number, number];
  readonly children: Part[] = [];
  private readonly cells = new Map<string, { at: Vec3; color: string; glow: boolean }>();
  private cached: Face[][] | null = null;

  constructor(pivot: Vec3 = [0, 0, 0]) {
    this.pivot = [...pivot];
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, glow = false): this {
    for (let i = x; i < x + w; i++) {
      for (let j = y; j < y + h; j++) {
        for (let k = z; k < z + d; k++) this.cells.set(key(i, j, k), { at: [i, j, k], color, glow });
      }
    }
    this.cached = null;
    return this;
  }

  dot(x: number, y: number, z: number, color: string, glow = false): this {
    return this.box(x, y, z, 1, 1, 1, color, glow);
  }

  erase(x: number, y: number, z: number): this {
    this.cells.delete(key(x, y, z));
    this.cached = null;
    return this;
  }

  add(...parts: Part[]): this {
    this.children.push(...parts);
    return this;
  }

  /** Komşusu olmayan yüzler, yönlerine göre gruplu. İki küpün arasında kalan yüz hiç çizilmez. */
  faces(): Face[][] {
    this.cached ??= NORMALS.map(([nx, ny, nz]) => {
      const list: Face[] = [];
      for (const { at: [x, y, z], color, glow } of this.cells.values()) {
        if (this.cells.has(key(x + nx, y + ny, z + nz))) continue;
        list.push({ c: [x + 0.5 + nx / 2, y + 0.5 + ny / 2, z + 0.5 + nz / 2], color, glow });
      }
      return list;
    });
    return this.cached;
  }
}

function multiply(a: Matrix, b: Matrix): number[] {
  const out: number[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      out.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0));
    }
  }
  return out;
}

const rotateX = (t: number): Matrix => [1, 0, 0, 0, 0, Math.cos(t), -Math.sin(t), 0, 0, Math.sin(t), Math.cos(t), 0];
const rotateY = (t: number): Matrix => [Math.cos(t), 0, Math.sin(t), 0, 0, 1, 0, 0, -Math.sin(t), 0, Math.cos(t), 0];
const rotateZ = (t: number): Matrix => [Math.cos(t), -Math.sin(t), 0, 0, Math.sin(t), Math.cos(t), 0, 0, 0, 0, 1, 0];
const translate = ([x, y, z]: Vec3): Matrix => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];

const RIM = [190, 242, 100];

/** Yüzün rengi: üstten ve önden gelen ışık, yan kenarda hafif yeşil parıltı. */
function shade(color: string, n: Vec3): string {
  const light = 0.7 + 0.36 * Math.max(0, n[0] * -0.35 + n[1] * 0.62 + n[2] * 0.7) + 0.1 * Math.max(0, n[1]);
  const rim = Math.max(0, n[0] * 0.95 - n[2] * 0.2) * 0.28;
  const rgb = [1, 3, 5].map((i, c) => {
    const base = parseInt(color.slice(i, i + 2), 16);
    return Math.min(255, Math.round(base * light * (1 - rim) + RIM[c] * rim));
  });
  return `rgb(${rgb.join(",")})`;
}

export interface View {
  /** Kendi ekseni etrafında dönüş (radyan). */
  yaw: number;
  /** Kameranın yukarıdan bakış açısı (radyan). */
  pitch: number;
  /** Bir küpün kenarı (CSS pikseli). */
  scale: number;
  /** Modelin başlangıç noktasının ekrandaki yeri. */
  x: number;
  y: number;
}

export function drawModel(g: CanvasRenderingContext2D, model: Part, view: View) {
  // Her öğe: derinlik, renk ve dört köşenin ekran konumu.
  const quads: { depth: number; color: string; p: number[] }[] = [];

  const visit = (part: Part, parent: Matrix) => {
    const m = [translate(part.pivot), rotateY(part.ry), rotateX(part.rx), rotateZ(part.rz)].reduce(multiply, parent);
    part.faces().forEach((faces, dir) => {
      const [nx, ny, nz] = NORMALS[dir];
      const n: Vec3 = [
        m[0] * nx + m[1] * ny + m[2] * nz,
        m[4] * nx + m[5] * ny + m[6] * nz,
        m[8] * nx + m[9] * ny + m[10] * nz,
      ];
      if (faces.length === 0 || n[2] <= 0.001) return; // Kameraya arkası dönük.
      // Yüzün iki kenar yönü (sütunlar), ekrana ölçeklenmiş yarım uzunluklarıyla.
      const [u, v] = nx ? [1, 2] : ny ? [0, 2] : [0, 1];
      const half = view.scale / 2;
      const ux = m[u] * half;
      const uy = -m[4 + u] * half;
      const vx = m[v] * half;
      const vy = -m[4 + v] * half;
      const shades = new Map<string, string>();
      for (const { c, color, glow } of faces) {
        let fill = glow ? color : shades.get(color);
        if (!fill) shades.set(color, (fill = shade(color, n)));
        const sx = view.x + (m[0] * c[0] + m[1] * c[1] + m[2] * c[2] + m[3]) * view.scale;
        const sy = view.y - (m[4] * c[0] + m[5] * c[1] + m[6] * c[2] + m[7]) * view.scale;
        quads.push({
          depth: m[8] * c[0] + m[9] * c[1] + m[10] * c[2] + m[11],
          color: fill,
          p: [sx - ux - vx, sy - uy - vy, sx + ux - vx, sy + uy - vy, sx + ux + vx, sy + uy + vy, sx - ux + vx, sy - uy + vy],
        });
      }
    });
    for (const child of part.children) visit(child, m);
  };
  visit(model, multiply(rotateX(view.pitch), rotateY(view.yaw)));

  quads.sort((a, b) => a.depth - b.depth);
  // Arka arkaya gelen aynı renkli yüzler tek seferde boyanır; çizim çağrısı sayısı belirgin azalır.
  g.lineWidth = 0.7;
  const paint = () => {
    g.fill();
    g.stroke(); // Komşu yüzlerin arasında ince çizgi kalmasın.
  };
  let current = "";
  for (const { color, p } of quads) {
    if (color !== current) {
      if (current) paint();
      current = color;
      g.fillStyle = color;
      g.strokeStyle = color;
      g.beginPath();
    }
    g.moveTo(p[0], p[1]);
    g.lineTo(p[2], p[3]);
    g.lineTo(p[4], p[5]);
    g.lineTo(p[6], p[7]);
    g.closePath();
  }
  if (current) paint();
}

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface Stage {
  /** Bir sonraki ekran karesinde yeniden çizer. */
  invalidate(): void;
  destroy(): void;
}

/**
 * Canvas'ı ekrana hazırlar. Sürekli dönen bir döngü yoktur: yalnızca `paint` true döndükçe
 * (hareket sürüyorsa) ya da invalidate() çağrılınca çizilir; öğe ekranda değilken durur.
 * `paint`e önceki kareden bu yana geçen süre (saniye) verilir.
 */
export function createStage(
  canvas: HTMLCanvasElement,
  paint: (g: CanvasRenderingContext2D, width: number, height: number, dt: number) => boolean,
): Stage {
  const g = canvas.getContext("2d");
  let frame = 0;
  let last = 0;
  let visible = false;

  const run = (now: number) => {
    frame = 0;
    if (!g) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, width, height);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (paint(g, width, height, dt)) invalidate();
    else last = 0;
  };
  function invalidate() {
    if (visible && !frame) frame = requestAnimationFrame(run);
  }

  const seen = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    invalidate();
  });
  const resized = new ResizeObserver(invalidate);
  seen.observe(canvas);
  resized.observe(canvas);
  return {
    invalidate,
    destroy() {
      visible = false;
      cancelAnimationFrame(frame);
      seen.disconnect();
      resized.disconnect();
    },
  };
}
