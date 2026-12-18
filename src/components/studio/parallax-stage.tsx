"use client";

// Stüdyo sahnesinin istemci katmanı:
// 1. Parallax: fare sahnede gezinirken --px / --py değişkenleri -1…1 arasında ayarlanır;
//    camdan görünen manzaranın katmanları farklı hızda kayar (studio.css).
// 2. Odaya giriş (sinematik "kapıdan girme"):
//    a) Kamera tıklanan bölüme hızlanarak yaklaşır; ekranın kenarları bölümün etrafında
//       daire şeklinde kararır (iris kapanır).
//    b) Karanlıkta "Odaya giriliyor…" yazısıyla yeni sayfa beklenir.
//    c) Oda sayfasında iris ortadan açılır ve oda öne doğru gelir (rooms.css): hareket ileri sürer.
//    Yeni sekmede açma (Ctrl/Cmd/orta tık) ve "hareketi azalt" tercihinde animasyon yapılmaz.
//    Geri tuşuyla dönüldüğünde sahne eski hâline döner.

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

const ZOOM_MS = 900;
const VEIL_ID = "room-transition-veil";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Sahneyi yakınlaşmadan önceki hâline döndürür (geri gelindiğinde ya da sayfa gizlenirken). */
function resetStage(stage: HTMLDivElement | null) {
  if (!stage) return;
  for (const prop of ["transform", "transform-origin", "transition", "filter", "position", "z-index", "overflow"]) {
    stage.style.removeProperty(prop);
  }
  stage.style.setProperty("--px", "0");
  stage.style.setProperty("--py", "0");
  document.documentElement.style.overflow = "";
}

export function ParallaxStage({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const entering = useRef(false);
  const router = useRouter();

  // Sayfa yeniden görünür olduğunda (geri tuşu, önbellekten dönüş) sahne sıfırlanır.
  useEffect(() => {
    const stage = ref.current;
    entering.current = false;
    resetStage(stage);
    const onShow = () => {
      entering.current = false;
      resetStage(ref.current);
      document.getElementById(VEIL_ID)?.remove();
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("pageshow", onShow);
      resetStage(stage);
    };
  }, []);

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
    const href = (e.target as Element).closest?.("a.zone")?.getAttribute("href");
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
    const cx = target.left + target.width / 2;
    const cy = target.top + target.height / 2;
    // Bölüm ekranı taşacak kadar büyütülür: kamera odanın içine girer.
    const scale = Math.min(7, Math.max(2.2, Math.min(vw / target.width, vh / target.height) * 1.6));

    stage.style.transformOrigin = `${cx - stageBox.left}px ${cy - stageBox.top}px`;
    stage.style.transition = `transform ${ZOOM_MS}ms cubic-bezier(0.7, 0, 0.84, 0), filter ${ZOOM_MS}ms ease-in`;
    stage.style.position = "relative";
    stage.style.zIndex = "60";
    stage.style.overflow = "visible";
    stage.style.setProperty("--px", "0");
    stage.style.setProperty("--py", "0");
    document.documentElement.style.overflow = "hidden";

    // İris: hedef bölümün merkezinde, kenarlardan içeri kapanan karanlık bir daire.
    const veil = document.createElement("div");
    veil.id = VEIL_ID;
    veil.setAttribute("aria-hidden", "true");
    veil.style.cssText = "position:fixed;inset:0;z-index:70;pointer-events:none;overflow:hidden";
    const iris = document.createElement("div");
    const start = Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)) * 2.2;
    iris.style.cssText = [
      "position:absolute",
      `left:${cx}px`,
      `top:${cy}px`,
      `width:${start}px`,
      `height:${start}px`,
      "border-radius:50%",
      "transform:translate(-50%,-50%)",
      "box-shadow:0 0 0 300vmax var(--background), inset 0 0 60px 30px var(--background)",
      `transition:width ${ZOOM_MS * 0.75}ms cubic-bezier(0.6,0,0.9,0.4) ${ZOOM_MS * 0.25}ms, height ${ZOOM_MS * 0.75}ms cubic-bezier(0.6,0,0.9,0.4) ${ZOOM_MS * 0.25}ms`,
    ].join(";");
    const note = document.createElement("p");
    note.textContent = "Odaya giriliyor…";
    note.style.cssText =
      "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);margin:0;font:500 13px var(--font-pixelify),sans-serif;letter-spacing:.08em;color:#bef264;opacity:0;transition:opacity 300ms ease 1200ms";
    veil.append(iris, note);
    document.body.appendChild(veil);

    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        stage.style.transform = `translate(${vw / 2 - cx}px, ${vh / 2 - cy}px) scale(${scale})`;
        stage.style.filter = "brightness(1.2) saturate(1.15) blur(1px)";
        iris.style.width = "0px";
        iris.style.height = "0px";
        note.style.opacity = "1";
      }),
    );

    // Yaklaşma bitince sayfa açılır. Oda sayfası kendi irisini karanlıktan başlatır;
    // o çizilir çizilmez bu perde kaldırılır (arada aydınlık bir kare görünmez).
    const targetPath = new URL(href, window.location.href).pathname;
    window.setTimeout(() => {
      router.push(href);
      const started = Date.now();
      const lift = () => {
        const arrived = window.location.pathname === targetPath;
        if (!arrived && Date.now() - started < 8000) return void window.setTimeout(lift, 40);
        window.setTimeout(() => {
          veil.style.transition = "opacity 260ms ease-out";
          veil.style.opacity = "0";
          window.setTimeout(() => veil.remove(), 300);
          document.documentElement.style.overflow = "";
        }, 60);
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
