"use client";

// Giriş kartının üst kenarında oturan karakter: başıyla fareyi izler, şifre alanına geçilince
// gözlerini kapatır. Süs öğesidir; ekran okuyucuya söylenmez ve tıklamaları engellemez.
// Dar ekranda kartın üstünde yer olmadığı için gösterilmez ve çizim kodu da yüklenmez.
// Konumu `relative` olan bir kartın içine konur; formun kendisine dokunmaz.

import { useEffect, useRef } from "react";

const WIDE = "(min-width: 1024px)";

export function FormBuddy() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const wide = window.matchMedia(WIDE);
    const start = () => {
      if (!wide.matches) return;
      wide.removeEventListener("change", start);
      void import("./form-buddy-scene").then(({ createFormBuddy }) => {
        if (!gone) stop = createFormBuddy(el);
      });
    };
    wide.addEventListener("change", start);
    start();
    return () => {
      gone = true;
      wide.removeEventListener("change", start);
      stop?.();
    };
  }, []);

  return <canvas ref={canvas} aria-hidden data-buddy className="pointer-events-none absolute -top-[7.6rem] right-6 hidden size-44 lg:block" />;
}
