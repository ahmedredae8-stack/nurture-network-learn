// Dependency-free canvas confetti bursts for celebration moments.

interface Piece {
  x: number; y: number; vx: number; vy: number;
  size: number; rot: number; vr: number; color: string; shape: "rect" | "circle";
}

const COLORS = ["#7c5cff", "#c06bff", "#3ec6ff", "#ffc247", "#ff6b8b", "#4ade80"];

function makePieces(count: number, origin: { x: number; y: number }, spread: number): Piece[] {
  return Array.from({ length: count }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread;
    const speed = 6 + Math.random() * 9;
    return {
      x: origin.x,
      y: origin.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 5 + Math.random() * 7,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      shape: Math.random() < 0.3 ? "circle" : "rect",
    };
  });
}

function run(pieces: Piece[], duration: number) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999";
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  document.body.appendChild(canvas);
  const g = canvas.getContext("2d");
  if (!g) { canvas.remove(); return; }
  g.scale(dpr, dpr);

  let last = performance.now();
  let elapsed = 0;
  let raf = 0;

  const tick = (now: number) => {
    const dt = Math.min((now - last) / 16.7, 3);
    last = now;
    elapsed += now - last + dt * 16.7; // rough ms accumulation
    g.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const alive: Piece[] = [];
    for (const p of pieces) {
      p.vy += 0.28 * dt; // gravity
      p.vx *= 0.99;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.y < window.innerHeight + 40) alive.push(p);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.color;
      if (p.shape === "circle") {
        g.beginPath();
        g.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      g.restore();
    }
    pieces = alive;
    if (elapsed < duration && pieces.length > 0) {
      raf = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(raf);
      canvas.remove();
    }
  };
  raf = requestAnimationFrame(tick);
}

/** Big burst from the center-bottom — for lesson completion. */
export function fireConfetti() {
  if (typeof window === "undefined") return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const origin = { x: w / 2, y: h * 0.65 };
  run(makePieces(90, origin, 1.6), 2600);
}

/** Small side bursts — for correct answers and milestones. */
export function fireConfettiSmall() {
  if (typeof window === "undefined") return;
  const w = window.innerWidth;
  run(makePieces(28, { x: w * 0.5, y: window.innerHeight * 0.4 }, 2.6), 1400);
}
