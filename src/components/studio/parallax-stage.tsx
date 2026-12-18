"use client";

// Fare (ya da parmak) sahnenin üzerinde gezinirken --px / --py değişkenlerini -1…1 arasında ayarlar.
// Camdan görünen manzaranın katmanları bu değerlere göre farklı hızda kayar (studio.css).
// React durumu kullanılmaz; her harekette yeniden çizim yapılmaz. Hareket azaltma tercihinde kapalıdır.

import { useRef, type ReactNode } from "react";

export function ParallaxStage({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const box = el.getBoundingClientRect();
      const px = ((clientX - box.left) / box.width) * 2 - 1;
      const py = ((clientY - box.top) / box.height) * 2 - 1;
      el.style.setProperty("--px", px.toFixed(3));
      el.style.setProperty("--py", py.toFixed(3));
    });
  }

  function onLeave() {
    ref.current?.style.setProperty("--px", "0");
    ref.current?.style.setProperty("--py", "0");
  }

  return (
    <div ref={ref} className={className} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </div>
  );
}
