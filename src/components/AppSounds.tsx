import { useEffect } from "react";

const KEY = "kodo-sound-enabled";
function tone(kind: "tap" | "success") {
  if (window.localStorage.getItem(KEY) === "0") return;
  const AudioContextCtor = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return;
  const ctx = new AudioContextCtor();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(kind === "success" ? 660 : 330, ctx.currentTime);
  if (kind === "success") oscillator.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
  gain.gain.setValueAtTime(0.035, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
  oscillator.connect(gain); gain.connect(ctx.destination); oscillator.start(); oscillator.stop(ctx.currentTime + 0.15);
  oscillator.addEventListener("ended", () => void ctx.close());
}
export function AppSounds() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest("button,a,[role='button']")) return;
      tone("tap");
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, []);
  return null;
}
