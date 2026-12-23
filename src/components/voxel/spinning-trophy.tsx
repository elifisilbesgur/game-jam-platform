"use client";

// Ödül kartındaki dönen kupa. Ekrana girince birkaç tur atıp durur; kartın üzerine gelince yeniden döner.
// Süs öğesidir: ödülün adı kartta yazıyla durur. "Hareketi azalt" tercihinde kupa sabit çizilir.

import { useEffect, useRef } from "react";

export function SpinningTrophy({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stop: (() => void) | undefined;
    let gone = false;
    void import("./trophy-scene").then(({ createTrophy }) => {
      if (!gone) stop = createTrophy(el);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  return <canvas ref={canvas} aria-hidden data-trophy className={`pointer-events-none size-24 shrink-0 ${className}`} />;
}
