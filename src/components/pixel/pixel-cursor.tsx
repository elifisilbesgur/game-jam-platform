"use client";

// Piksel fare imleci: imlecin şekli sayfadaki yere göre değişir (cursor-art.ts), hareket edince
// arkasında sönen kareler kalır, tıklayınca kareler saçılır.
// - Yalnızca fareyle çalışır; dokunmatikte hiçbir şey yüklenmez ya da çizilmez.
// - "Hareketi azalt" tercihinde iz ve saçılma yoktur, yalnızca imlecin şekli değişir.
// - Kareler sönünce çizim durur; fare dururken işlemci kullanılmaz.

import { useEffect } from "react";
import { CURSOR_COLORS, cursorCss } from "./cursor-art";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  /** Kalan ömür ve toplam ömür (saniye). */
  left: number;
  life: number;
}

const GRID = 3;
const GAP = 14;
const MAX_SPARKS = 90;
// Koyu ve açık zemin için ayrı tonlar; yeşil daha sık gelir.
const DARK = ["#bef264", "#bef264", "#a99bff", "#bef264", "#5ee7f5", "#bef264", "#ff7fe0"];
const LIGHT = ["#65a30d", "#84cc16", "#7c6cf0", "#65a30d", "#0891b2", "#84cc16", "#db2777"];
const snap = (v: number) => Math.round(v / GRID) * GRID;

function sprite(rows: string[], pixel: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = rows[0].length * pixel;
  canvas.height = rows.length * pixel;
  const g = canvas.getContext("2d")!;
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (!CURSOR_COLORS[c]) return;
      g.fillStyle = CURSOR_COLORS[c];
      g.fillRect(x * pixel, y * pixel, pixel, pixel);
    }),
  );
  return canvas.toDataURL();
}

function startTrail(): () => void {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.trail = "";
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:80;pointer-events:none;image-rendering:pixelated";
  const g = canvas.getContext("2d")!;
  let sparks: Spark[] = [];
  let from: { x: number; y: number } | null = null;
  let count = 0;
  let frame = 0;
  let last = 0;

  const spawn = (x: number, y: number, vx: number, vy: number, life: number) => {
    count += 1;
    if (sparks.length >= MAX_SPARKS) sparks.shift();
    sparks.push({ x, y, vx, vy, size: 7 + Math.random() * 7, color: count, left: life, life });
    if (!frame) {
      if (!canvas.isConnected) document.body.append(canvas);
      last = performance.now();
      frame = requestAnimationFrame(paint);
    }
  };

  function paint(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // Kareler büyük piksellerdir; ekran yoğunluğu kadar çözünürlük gerekmez.
    if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    g.clearRect(0, 0, canvas.width, canvas.height);
    const colors = document.documentElement.classList.contains("dark") ? DARK : LIGHT;
    sparks = sparks.filter((s) => (s.left -= dt) > 0);
    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 60 * dt;
      const t = s.left / s.life;
      const size = Math.max(GRID, snap(s.size * (0.35 + 0.65 * t)));
      g.globalAlpha = Math.min(1, t * 1.4);
      g.fillStyle = colors[s.color % colors.length];
      g.fillRect(snap(s.x - size / 2), snap(s.y - size / 2), size, size);
    }
    g.globalAlpha = 1;
    frame = 0;
    if (sparks.length) frame = requestAnimationFrame(paint);
    else canvas.remove();
  }

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const to = { x: e.clientX, y: e.clientY };
    if (!from) return void (from = to);
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    if (distance < GAP) return;
    // Hızlı harekette aradaki boşluk doldurulur; çok uzun sıçramada kare sayısı sınırlanır.
    const steps = Math.min(12, Math.floor(distance / GAP));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      // İz okun ucunun biraz altından çıkar; imlecin gösterdiği yeri kapatmaz.
      spawn(from.x + (to.x - from.x) * t + 10 + (Math.random() - 0.5) * 10, from.y + (to.y - from.y) * t + 20 + (Math.random() - 0.5) * 6, 0, 8, 0.4 + Math.random() * 0.25);
    }
    from = to;
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const speed = 70 + Math.random() * 80;
      spawn(e.clientX, e.clientY, Math.cos(angle) * speed, Math.sin(angle) * speed - 20, 0.45);
    }
  };
  const onLeave = () => (from = null);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  return () => {
    cancelAnimationFrame(frame);
    canvas.remove();
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    document.documentElement.removeEventListener("pointerleave", onLeave);
  };
}

export function PixelCursor() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const root = document.documentElement;
    const style = document.createElement("style");
    style.textContent = cursorCss(sprite);
    document.head.append(style);
    root.classList.add("pixel-cursor");

    // Tercih sayfa açıkken değişirse iz hemen durur ya da başlar.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    const apply = () => {
      stop?.();
      stop = reduced.matches ? undefined : startTrail();
    };
    apply();
    reduced.addEventListener("change", apply);
    return () => {
      reduced.removeEventListener("change", apply);
      stop?.();
      root.classList.remove("pixel-cursor");
      style.remove();
    };
  }, []);
  return null;
}
