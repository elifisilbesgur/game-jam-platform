"use client";

// Stüdyo sahnesinin istemci katmanı:
// 1. Parallax: fare sahnede gezinirken --px / --py değişkenleri -1…1 arasında ayarlanır;
//    camdan görünen manzaranın katmanları farklı hızda kayar (studio.css).
// 2. Odaya giriş: bir bölüme tıklanınca kamera o bölüme yaklaşır ve ekran kararır, sonra sayfa açılır.
//    Açılan sayfadaki oda arka planı yerine oturarak (rooms.css) "içeri girdik" hissini tamamlar.
//    Yeni sekmede açma (Ctrl/Cmd/orta tık) ve "hareketi azalt" tercihinde animasyon yapılmaz.

import { useRouter } from "next/navigation";
import { useRef, type ReactNode } from "react";

const ZOOM_MS = 700;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function ParallaxStage({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const entering = useRef(false);
  const router = useRouter();

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || entering.current || reducedMotion()) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const box = el.getBoundingClientRect();
      el.style.setProperty("--px", (((clientX - box.left) / box.width) * 2 - 1).toFixed(3));
      el.style.setProperty("--py", (((clientY - box.top) / box.height) * 2 - 1).toFixed(3));
    });
  }

  function onLeave() {
    if (entering.current) return;
    ref.current?.style.setProperty("--px", "0");
    ref.current?.style.setProperty("--py", "0");
  }

  /** Bölümün üzerine gelince hedef sayfa önceden yüklenir; giriş animasyonu bitince bekletmez. */
  function onOver(e: React.PointerEvent<HTMLDivElement>) {
    const zone = (e.target as Element).closest?.("a.zone");
    const href = zone?.getAttribute("href");
    if (href) router.prefetch(href);
  }

  function onClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const zone = (e.target as Element).closest?.("a.zone");
    const href = zone?.getAttribute("href");
    const el = ref.current;
    if (!zone || !href || !el || entering.current || reducedMotion()) return;
    e.preventDefault();
    enterRoom(el, zone.getBoundingClientRect(), href);
  }

  function enterRoom(stage: HTMLDivElement, target: DOMRect, href: string) {
    entering.current = true;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const stageBox = stage.getBoundingClientRect();
    // Bölüm ekranı dolduracak kadar büyütülür (en fazla 5 kat) ve ekranın ortasına getirilir.
    const scale = Math.min(5, Math.max(1.6, Math.min(vw / target.width, vh / target.height) * 0.95));
    const cx = target.left + target.width / 2;
    const cy = target.top + target.height / 2;
    stage.style.transformOrigin = `${cx - stageBox.left}px ${cy - stageBox.top}px`;
    stage.style.transition = `transform ${ZOOM_MS}ms cubic-bezier(0.55, 0, 0.3, 1), filter ${ZOOM_MS}ms ease-in`;
    stage.style.position = "relative";
    stage.style.zIndex = "60";
    stage.style.overflow = "visible";
    stage.style.setProperty("--px", "0");
    stage.style.setProperty("--py", "0");
    requestAnimationFrame(() => {
      stage.style.transform = `translate(${vw / 2 - cx}px, ${vh / 2 - cy}px) scale(${scale})`;
      stage.style.filter = "brightness(1.15) saturate(1.1)";
    });

    // Yaklaşmanın sonunda ekran odanın karanlığına geçer; yeni sayfa açılınca perde kalkar.
    const veil = document.createElement("div");
    veil.setAttribute("aria-hidden", "true");
    veil.style.cssText = `position:fixed;inset:0;z-index:70;pointer-events:none;background:var(--background);opacity:0;transition:opacity ${ZOOM_MS * 0.45}ms ease-in ${ZOOM_MS * 0.55}ms`;
    document.body.appendChild(veil);
    requestAnimationFrame(() => (veil.style.opacity = "1"));
    document.documentElement.style.overflow = "hidden";

    const target_path = new URL(href, window.location.href).pathname;
    window.setTimeout(() => {
      router.push(href);
      const started = Date.now();
      const lift = () => {
        const arrived = window.location.pathname === target_path;
        if (!arrived && Date.now() - started < 4000) return void window.setTimeout(lift, 50);
        document.documentElement.style.overflow = "";
        veil.style.transition = "opacity 420ms ease-out";
        veil.style.opacity = "0";
        window.setTimeout(() => veil.remove(), 450);
      };
      lift();
    }, ZOOM_MS);
  }

  return (
    <div
      ref={ref}
      className={className}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onPointerOver={onOver}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
