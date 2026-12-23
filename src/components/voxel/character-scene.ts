// Ana sayfadaki döndürülebilir karakter sahnesi. character-picker.tsx bu dosyayı yalnızca bölüm
// ekrana yaklaşınca yükler; ana sayfanın ilk açılışına yük getirmez.

import { createStage, drawModel, prefersReducedMotion } from "./engine";
import { buildCat, buildCharacter, buildDisc, type CharacterRole } from "./models";

const FULL_TURN = Math.PI * 2;
const START_YAW = 0.45;
const GREETING_SECONDS = 1.6;

export interface CharacterScene {
  setRole(role: CharacterRole): void;
  /** Karakteri verilen açı kadar çevirir (radyan). */
  turn(delta: number): void;
  destroy(): void;
}

export function createCharacterScene(canvas: HTMLCanvasElement, initial: CharacterRole, onTurn: (degrees: number) => void): CharacterScene {
  const still = prefersReducedMotion();
  const build = (role: CharacterRole) => {
    const character = buildCharacter(role, "standing");
    const cat = buildCat();
    cat.pivot = [-11, 0, 4];
    cat.ry = 0.5;
    character.model.add(buildDisc(15), cat);
    return character;
  };
  const cast = new Map<CharacterRole, ReturnType<typeof build>>();
  const get = (role: CharacterRole) => {
    let found = cast.get(role);
    if (!found) cast.set(role, (found = build(role)));
    return found;
  };

  let role = initial;
  let yaw = START_YAW;
  let velocity = 0;
  // İlk görünüşte ve rol değişince karakter kendi etrafında bir tur atar.
  let greeting = still ? 0 : 1;
  let dragging: { id: number; x: number; at: number } | null = null;
  let blinkTimer = 0;

  const stage = createStage(canvas, (g, width, height, dt) => {
    if (!dragging) {
      greeting = Math.max(0, greeting - dt / GREETING_SECONDS);
      yaw += velocity * dt;
      velocity *= Math.exp(-3.2 * dt);
      if (Math.abs(velocity) < 0.05) velocity = 0;
    }
    const scale = Math.min(width, height) / 52;
    drawModel(g, get(role).model, {
      yaw: yaw - FULL_TURN * greeting ** 3,
      pitch: 0.22,
      scale,
      x: width / 2,
      y: height * 0.82,
    });
    return greeting > 0 || velocity !== 0;
  });

  const report = () => onTurn(Math.round((((yaw % FULL_TURN) + FULL_TURN) % FULL_TURN) * (180 / Math.PI)) % 360);

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    dragging = { id: e.pointerId, x: e.clientX, at: e.timeStamp };
    greeting = 0;
    velocity = 0;
    canvas.dataset.dragging = "true";
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const delta = ((e.clientX - dragging.x) / canvas.clientWidth) * Math.PI * 1.6;
    const seconds = Math.max(0.008, (e.timeStamp - dragging.at) / 1000);
    velocity = still ? 0 : Math.max(-9, Math.min(9, velocity * 0.6 + (delta / seconds) * 0.4));
    yaw += delta;
    dragging = { id: e.pointerId, x: e.clientX, at: e.timeStamp };
    stage.invalidate();
  };
  const onUp = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    // Bırakmadan önce bir an durulduysa savrulma olmaz.
    if (e.timeStamp - dragging.at > 80) velocity = 0;
    dragging = null;
    delete canvas.dataset.dragging;
    report();
    stage.invalidate();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);

  // Göz kırpma: birkaç saniyede bir iki kare çizilir, arada hiçbir iş yapılmaz.
  const blink = (closed: boolean) => {
    get(role).setBlink(closed);
    stage.invalidate();
    blinkTimer = window.setTimeout(() => blink(!closed), closed ? 130 : 2600 + Math.random() * 2600);
  };
  if (!still) blinkTimer = window.setTimeout(() => blink(true), 3000);

  return {
    setRole(next) {
      if (next === role) return;
      get(role).setBlink(false);
      role = next;
      yaw = next === "DESIGNER" ? -START_YAW : START_YAW;
      velocity = 0;
      greeting = still ? 0 : 1;
      report();
      stage.invalidate();
    },
    turn(delta) {
      greeting = 0;
      velocity = 0;
      yaw += delta;
      report();
      stage.invalidate();
    },
    destroy() {
      window.clearTimeout(blinkTimer);
      stage.destroy();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    },
  };
}
