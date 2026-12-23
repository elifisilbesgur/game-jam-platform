"use client";

// Ana sayfadaki "Karakterini seç" bölümü: Programcı ya da Tasarımcı seçilir, 3 boyutlu karakter
// fareyle, parmakla ya da ok tuşlarıyla döndürülür. Metin ve düğmeler sunucudan hazır gelir;
// çizim kodu yalnızca bölüm ekrana yaklaşınca yüklenir.

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { CharacterScene } from "./character-scene";
import type { CharacterRole } from "./models";

const ROLES: { id: CharacterRole; label: string; text: string }[] = [
  { id: "PROGRAMMER", label: "Programcı", text: "Oyunun mantığını kurar, kodu yazar ve takımın deposunu yönetir." },
  { id: "DESIGNER", label: "Tasarımcı", text: "Karakterleri, sahneleri ve arayüzü çizer; oyunun nasıl göründüğüne karar verir." },
];
const KEY_STEP = Math.PI / 12;

export interface CharacterPickerProps {
  href: string;
  /** Başvuru açıksa düğme seçilen kategoriyle forma gider. */
  applying: boolean;
  quotas: Record<CharacterRole, number> | null;
}

export function CharacterPicker({ href, applying, quotas }: CharacterPickerProps) {
  const [role, setRole] = useState<CharacterRole>("PROGRAMMER");
  const [degrees, setDegrees] = useState(26);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<CharacterScene | null>(null);
  const roleRef = useRef(role);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        void import("./character-scene").then(({ createCharacterScene }) => {
          if (!gone) scene.current = createCharacterScene(el, roleRef.current, setDegrees);
        });
      },
      { rootMargin: "200px" },
    );
    near.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  function choose(next: CharacterRole) {
    roleRef.current = next;
    setRole(next);
    scene.current?.setRole(next);
  }

  function onKeyDown(e: KeyboardEvent) {
    const step = { ArrowLeft: -KEY_STEP, ArrowDown: -KEY_STEP, ArrowRight: KEY_STEP, ArrowUp: KEY_STEP }[e.key];
    if (!step) return;
    e.preventDefault();
    scene.current?.turn(step);
  }

  const active = ROLES.find((r) => r.id === role)!;

  return (
    <section
      aria-labelledby="karakter-baslik"
      className="grid items-center gap-6 rounded-2xl border border-zinc-200 bg-white/90 p-5 backdrop-blur-md sm:p-8 md:grid-cols-2 dark:border-white/10 dark:bg-zinc-950/85"
    >
      <div className="flex flex-col items-center gap-1">
        <canvas
          ref={canvas}
          role="slider"
          tabIndex={0}
          aria-label={`${active.label} karakterini döndür`}
          aria-valuemin={0}
          aria-valuemax={359}
          aria-valuenow={degrees}
          aria-valuetext={`${degrees} derece`}
          onKeyDown={onKeyDown}
          className="aspect-square w-full max-w-[26rem] cursor-grab touch-pan-y select-none rounded-xl bg-[radial-gradient(closest-side_at_50%_62%,rgb(124_108_240/0.32),transparent)] data-dragging:cursor-grabbing"
        />
        <p aria-hidden className="font-pixel text-xs text-zinc-600 dark:text-zinc-300">
          ↔ Sürükle, döndür
        </p>
      </div>
      <div className="flex flex-col items-start gap-4">
        <p className="font-pixel text-sm text-lime-800 dark:text-lime-300">Karakterini seç</p>
        <h2 id="karakter-baslik" className="font-display text-3xl font-semibold uppercase leading-tight tracking-wide sm:text-4xl">
          Stüdyoda sana da <span className="text-lime-700 md:block dark:text-lime-300">bir yer var</span>
        </h2>
        <div role="group" aria-label="Kategori" className="flex gap-2.5">
          {ROLES.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={r.id === role}
              onClick={() => choose(r.id)}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold transition-colors hover:border-zinc-400 aria-pressed:border-lime-300 aria-pressed:bg-lime-300 aria-pressed:text-zinc-950 dark:border-white/15 dark:hover:border-white/30 dark:aria-pressed:border-lime-300"
            >
              {r.label}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="min-h-12 max-w-md text-pretty text-zinc-600 dark:text-zinc-300">
          {active.text}
        </p>
        {quotas && (
          <dl className="flex gap-7">
            <Quota term={`${active.label} kontenjanı`} value={quotas[role]} />
            <Quota term="Toplam yer" value={quotas.PROGRAMMER + quotas.DESIGNER} />
          </dl>
        )}
        <Link
          href={applying ? `${href}?kategori=${role}` : href}
          className="rounded-lg bg-lime-300 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-lime-200"
        >
          {applying ? `${active.label} olarak başvur` : "Etkinliğe git"}
        </Link>
      </div>
    </section>
  );
}

function Quota({ term, value }: { term: string; value: number }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-zinc-600 dark:text-zinc-400">{term}</dt>
      <dd className="font-display text-3xl font-semibold tabular-nums">{value.toLocaleString("tr-TR")}</dd>
    </div>
  );
}
