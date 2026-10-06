import { useEffect } from "react";

const KEY = "kodo-sound-enabled";
export type SoundKind = "tap" | "success" | "wrong" | "complete";

let ctx: AudioContext | null = null;
function getCtx() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function note(c: AudioContext, freq: number, start: number, dur: number, vol: number, type: OscillatorType = "sine") {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + start);
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g); g.connect(c.destination);
  o.start(c.currentTime + start); o.stop(c.currentTime + start + dur + 0.02);
}

export function soundEnabled() {
  return typeof window !== "undefined" && window.localStorage.getItem(KEY) !== "0";
}
export function setSoundEnabled(on: boolean) {
  window.localStorage.setItem(KEY, on ? "1" : "0");
}

/** Play a short synthesized Kodo sound effect. */
export function playSound(kind: SoundKind) {
  if (!soundEnabled()) return;
  const c = getCtx();
  if (!c) return;
  if (kind === "tap") note(c, 520, 0, 0.08, 0.12, "triangle");
  if (kind === "success") { note(c, 660, 0, 0.12, 0.2); note(c, 990, 0.09, 0.2, 0.2); }
  if (kind === "wrong") { note(c, 300, 0, 0.14, 0.18, "square"); note(c, 220, 0.12, 0.2, 0.16, "square"); }
  if (kind === "complete") [523, 659, 784, 1046].forEach((f, i) => note(c, f, i * 0.11, 0.25, 0.2, "triangle"));
}

export function AppSounds() {
  useEffect(() => {
    const unlock = () => getCtx();
    const onClick = (event: MouseEvent) => {
      const t = event.target;
      if (!(t instanceof Element) || !t.closest("button,a,[role='button']")) return;
      playSound("tap");
    };
    const onCustom = (e: Event) => playSound((e as CustomEvent<SoundKind>).detail);
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("click", onClick);
    window.addEventListener("kodo-sound", onCustom);
    return () => {
      window.removeEventListener("click", onClick);
      window.removeEventListener("kodo-sound", onCustom);
    };
  }, []);
  return null;
}
