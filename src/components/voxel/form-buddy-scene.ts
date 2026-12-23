// Giriş kartındaki karakterin hareketleri (form-buddy.tsx yalnızca geniş ekranda yükler).

import { createStage, drawModel, prefersReducedMotion } from "./engine";
import { buildCharacter } from "./models";

const WAVE_SECONDS = 1.8;
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function createFormBuddy(canvas: HTMLCanvasElement): () => void {
  const still = prefersReducedMotion();
  const buddy = buildCharacter("PROGRAMMER", "sitting");
  const { head, leftArm, rightArm, shins } = buddy;
  const isPassword = (t: EventTarget | null) => t instanceof HTMLInputElement && t.name === "password";

  // Hedefler olaylarla değişir, gerçek değerler her karede hedefe yaklaşır.
  const target = { yaw: 0, pitch: 0, cover: isPassword(document.activeElement) ? 1 : 0 };
  const now = { ...target };
  let wave = still ? 0 : WAVE_SECONDS;
  let swing = 0;

  const stage = createStage(canvas, (g, width, height, dt) => {
    const step = still ? 1 : 1 - Math.exp(-10 * dt);
    let moving = false;
    for (const k of ["yaw", "pitch", "cover"] as const) {
      now[k] += (target[k] - now[k]) * step;
      if (Math.abs(target[k] - now[k]) > 0.004) moving = true;
      else now[k] = target[k];
    }
    wave = target.cover ? 0 : Math.max(0, wave - dt);
    swing += moving || wave ? dt : 0;

    const { cover } = now;
    head.ry = now.yaw * (1 - cover);
    head.rx = now.pitch * (1 - cover);
    // El sallarken sağ kol havadadır; şifre yazılırken iki el gözlerin önüne gelir.
    const raised = Math.min(1, wave / 0.35) * (1 - cover);
    leftArm.rx = -0.25 - 2.25 * cover;
    leftArm.rz = -0.18 + 0.6 * cover;
    rightArm.rx = (-0.25 - 2.25 * cover) * (1 - raised);
    rightArm.rz = (0.18 - 0.6 * cover) * (1 - raised) + (2 + Math.sin(wave * 13) * 0.25) * raised;
    leftArm.pivot[2] = rightArm.pivot[2] = 3 * cover;
    shins.forEach((s, i) => (s.rx = Math.sin(swing * 4) * (i ? -0.16 : 0.16)));

    drawModel(g, buddy.model, { yaw: -0.3 + 0.3 * cover, pitch: 0.36, scale: width / 42, x: width / 2, y: height * 0.692 });
    return moving || wave > 0;
  });

  const onPointer = (e: PointerEvent) => {
    if (still || e.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    target.yaw = clamp((e.clientX - (box.left + box.width / 2)) / 500 + 0.2, -0.8, 0.9);
    target.pitch = clamp((e.clientY - (box.top + box.height * 0.4)) / 800, -0.2, 0.42);
    if (!target.cover) stage.invalidate();
  };
  const onFocus = (e: FocusEvent) => {
    target.cover = isPassword(e.type === "focusin" ? e.target : e.relatedTarget) ? 1 : 0;
    stage.invalidate();
  };
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("focusin", onFocus);
  document.addEventListener("focusout", onFocus);

  return () => {
    stage.destroy();
    window.removeEventListener("pointermove", onPointer);
    document.removeEventListener("focusin", onFocus);
    document.removeEventListener("focusout", onFocus);
  };
}
