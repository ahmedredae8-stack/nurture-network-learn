// Kodo sound engine v2 — warm, musical, soft. No harsh electronic beeps.
// Sounds are opt-in per interaction: only meaningful moments make noise
// (answers, reveals, lesson completion). A tiny pop can be attached to
// buttons via [data-sfx="tap"].
import { useEffect, useState } from "react";

const KEY = "kodo-sound-enabled";
const VOL_KEY = "kodo-sound-volume";
export type SoundKind =
  | "tap" | "pop" | "reveal" | "success" | "wrong" | "complete" | "levelup" | "heart";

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

function masterVolume() {
  if (typeof window === "undefined") return 0.8;
  const raw = Number(window.localStorage.getItem(VOL_KEY));
  // Never allow 0/NaN — exponentialRampToValueAtTime rejects non-positive targets.
  const v = Number.isFinite(raw) ? raw : 0.8;
  return Math.min(1, Math.max(0.05, v));
}

/** A soft marimba-like tone: sine body + quiet overtone, gentle attack, long-ish decay. */
function tone(
  c: AudioContext,
  freq: number,
  start: number,
  dur: number,
  vol: number,
  opts: { type?: OscillatorType; glide?: number } = {},
) {
  const master = masterVolume();
  const t0 = c.currentTime + start;
  const o = c.createOscillator();
  const o2 = c.createOscillator();
  const g = c.createGain();
  o.type = opts.type ?? "sine";
  o.frequency.setValueAtTime(freq, t0);
  if (opts.glide) o.frequency.exponentialRampToValueAtTime(Math.max(40, opts.glide), t0 + dur);
  // quiet octave overtone gives the tone warmth without harshness
  o2.type = "sine";
  o2.frequency.setValueAtTime(freq * 2, t0);
  const g2 = c.createGain();
  g2.gain.value = 0.18;

  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * master), t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); o2.connect(g2); g2.connect(g);
  g.connect(c.destination);
  o.start(t0); o2.start(t0);
  o.stop(t0 + dur + 0.05); o2.stop(t0 + dur + 0.05);
}

/** Very short filtered noise "sparkle" used for celebration moments. */
function sparkle(c: AudioContext, start: number, vol = 0.05) {
  const master = masterVolume();
  const t0 = c.currentTime + start;
  const len = 0.18;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = c.createBufferSource();
  src.buffer = buf;
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 5000;
  const g = c.createGain();
  g.gain.value = vol * master;
  src.connect(hp); hp.connect(g); g.connect(c.destination);
  src.start(t0);
}

export function soundEnabled() {
  return typeof window !== "undefined" && window.localStorage.getItem(KEY) !== "0";
}
export function setSoundEnabled(on: boolean) {
  window.localStorage.setItem(KEY, on ? "1" : "0");
  window.dispatchEvent(new CustomEvent("kodo-sound-state"));
}

/** Play a Kodo sound effect. Safe to call anywhere; no-ops when muted or unsupported. */
export function playSound(kind: SoundKind) {
  if (!soundEnabled()) return;
  const c = getCtx();
  if (!c) return;
  // Sounds must never break the app — swallow any WebAudio quirk.
  try {
    switch (kind) {
    case "tap": // tiny soft pluck, opt-in only
      tone(c, 620, 0, 0.07, 0.045, { glide: 540 });
      break;
    case "pop":
      tone(c, 760, 0, 0.09, 0.07, { glide: 980 });
      break;
    case "reveal": // gentle rising two-note slide
      tone(c, 392, 0, 0.14, 0.05);
      tone(c, 523, 0.07, 0.16, 0.05);
      break;
    case "success": // happy marimba arpeggio
      tone(c, 523, 0, 0.22, 0.14);
      tone(c, 659, 0.08, 0.22, 0.13);
      tone(c, 784, 0.16, 0.34, 0.13);
      sparkle(c, 0.2, 0.04);
      break;
    case "wrong": // soft low "womp", never harsh
      tone(c, 240, 0, 0.2, 0.11, { glide: 190 });
      tone(c, 180, 0.12, 0.26, 0.1, { glide: 150 });
      break;
    case "complete": // celebratory fanfare
      [523, 659, 784, 1046].forEach((f, i) => tone(c, f, i * 0.12, 0.3, 0.12));
      tone(c, 1318, 0.5, 0.5, 0.1);
      sparkle(c, 0.15, 0.05);
      sparkle(c, 0.45, 0.05);
      sparkle(c, 0.75, 0.05);
      break;
    case "levelup":
      [392, 523, 659, 784, 1046].forEach((f, i) => tone(c, f, i * 0.09, 0.28, 0.12));
      sparkle(c, 0.5, 0.05);
      break;
    case "heart":
      tone(c, 880, 0, 0.14, 0.08);
      tone(c, 1174, 0.1, 0.22, 0.07);
      break;
    }
  } catch {
    // ignore WebAudio errors — sounds must never break the app
  }
}

/** One-tap mute toggle for the top bar. */
export function SoundToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const sync = () => setOn(soundEnabled());
    sync();
    window.addEventListener("kodo-sound-state", sync);
    return () => window.removeEventListener("kodo-sound-state", sync);
  }, []);
  return (
    <button
      type="button"
      onClick={() => { setSoundEnabled(!on); if (!on) playSound("pop"); }}
      aria-label={on ? "كتم الصوت" : "تشغيل الصوت"}
      title={on ? "كتم الصوت" : "تشغيل الصوت"}
      className={`pressable relative h-9 w-12 rounded-full border-2 transition-colors ${on ? "border-primary/40 bg-primary/10" : "border-border bg-secondary"}`}
    >
      <span className="absolute inset-0 flex items-center justify-center gap-[3px]">
        {[0.5, 1, 0.7, 0.9].map((h, i) => (
          <span
            key={i}
            className={`w-[3px] rounded-full ${on ? "bg-primary animate-pulse" : "bg-muted-foreground/50"}`}
            style={{ height: on ? `${h * 16}px` : "3px", animationDelay: `${i * 0.15}s`, transition: "height .3s" }}
          />
        ))}
      </span>
    </button>
  );
}

export function AppSounds() {
  useEffect(() => {
    const unlock = () => getCtx();
    // Opt-in taps only — no more beep on every click in the app.
    const onClick = (event: MouseEvent) => {
      const t = event.target;
      if (!(t instanceof Element) || !t.closest("[data-sfx]")) return;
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
