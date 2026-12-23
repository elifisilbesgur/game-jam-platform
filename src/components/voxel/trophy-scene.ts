// Dönen kupanın hareketi: hızlanıp yavaşlayarak döner, yıldızlı yüzü önde kalacak şekilde durur.

import { createStage, drawModel, prefersReducedMotion } from "./engine";
import { buildTrophy } from "./models";

const TURN = Math.PI * 2;
const REST_YAW = 0.4;
const SECONDS_PER_TURN = 1.7;

export function createTrophy(canvas: HTMLCanvasElement): () => void {
  const still = prefersReducedMotion();
  const trophy = buildTrophy();
  // Kalan tur sayısı; sıfıra inince kupa durur.
  let left = still ? 0 : 3;
  const stage = createStage(canvas, (g, width, height, dt) => {
    left = Math.max(0, left - (dt / SECONDS_PER_TURN) * Math.min(1, left + 0.08));
    drawModel(g, trophy, { yaw: REST_YAW - left * TURN, pitch: 0.22, scale: width / 28, x: width / 2, y: height * 0.8 });
    return left > 0;
  });
  const card = canvas.parentElement;
  const onEnter = () => {
    if (still || left >= 1) return;
    left += 1;
    stage.invalidate();
  };
  card?.addEventListener("pointerenter", onEnter);
  return () => {
    card?.removeEventListener("pointerenter", onEnter);
    stage.destroy();
  };
}
