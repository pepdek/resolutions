import { useMemo } from "react";
import rough from "roughjs";
import { INK, STONE, TEAL } from "./Tomb";

// The grave gets dug: 0 = checked in, digger waits; 1 = not yet today, digging has started;
// 2 = missed yesterday, the hole is ready. No words needed.
const gen = rough.generator();
const base = { roughness: 1.4, bowing: 1.2, stroke: INK, strokeWidth: 2 };

function digger(x: number, y: number, pose: 0 | 1 | 2) {
  // y = ground line under the feet
  const lean = pose === 2 ? 8 : 0;
  return [
    gen.circle(x + lean, y - 72, 18, { ...base, seed: 11 }),
    gen.line(x - 13 + lean, y - 80, x + 13 + lean, y - 80, { ...base, seed: 12, strokeWidth: 3 }), // hat brim
    gen.rectangle(x - 7 + lean, y - 92, 14, 11, { ...base, seed: 13, fill: INK, fillStyle: "solid" }), // hat
    gen.line(x + lean, y - 63, x, y - 30, { ...base, seed: 14 }), // body
    gen.line(x, y - 30, x - 10, y, { ...base, seed: 15 }),
    gen.line(x, y - 30, x + 10, y, { ...base, seed: 16 }),
    ...(pose === 1
      ? [gen.line(x + lean, y - 55, x + 22, y - 40, { ...base, seed: 17 }), gen.line(x + lean, y - 55, x + 26, y - 52, { ...base, seed: 18 }),
        gen.line(x + 14, y - 62, x + 44, y - 6, { ...base, seed: 19, stroke: "#6b4f2a", strokeWidth: 2.6 }),
        gen.path(`M${x + 38} ${y - 10} l12 6 l-4 8 l-12 -6 Z`, { ...base, seed: 20, fill: "#9a958a", fillStyle: "solid" })]
      : [gen.line(x + lean, y - 55, x + 24, y - 64, { ...base, seed: 17 }), gen.line(x + lean, y - 55, x + 20, y - 46, { ...base, seed: 18 }),
        gen.line(x + 26, y - 74, x + 30, y + 2, { ...base, seed: 19, stroke: "#6b4f2a", strokeWidth: 2.6 }),
        gen.path(`M${x + 24} ${y - 2} l12 0 l-2 14 l-8 0 Z`, { ...base, seed: 20, fill: "#9a958a", fillStyle: "solid" })]),
  ];
}

function scene(stage: 0 | 1 | 2) {
  const g = 150;
  const parts = [gen.path(`M6 ${g} Q 120 ${g - 6} 220 ${g} T 394 ${g - 2}`, { ...base, seed: 1, strokeWidth: 2.4 })];
  parts.push(gen.path(`M30 ${g} l-4 -12 M36 ${g} l2 -15 M360 ${g} l-4 -12 M367 ${g} l3 -16`, { ...base, seed: 2, stroke: TEAL }));
  if (stage === 0) {
    parts.push(gen.rectangle(170, g - 4, 90, 8, { ...base, seed: 3, fill: STONE, fillStyle: "hachure", hachureGap: 5, strokeWidth: 1.2 }));
  }
  if (stage >= 1) {
    const depth = stage === 1 ? 22 : 54;
    parts.push(gen.path(`M168 ${g} L172 ${g + depth} L258 ${g + depth} L262 ${g}`, { ...base, seed: 4, fill: "#3a332a", fillStyle: "solid" }));
    const h = stage === 1 ? 18 : 40;
    parts.push(gen.path(`M272 ${g} Q 300 ${g - h} 330 ${g}`, { ...base, seed: 5, fill: "#8a6a3b", fillStyle: "hachure", hachureGap: 4 }));
  }
  parts.push(...digger(stage === 2 ? 120 : 110, g, stage === 1 ? 1 : stage === 2 ? 2 : 0));
  return parts;
}

export function Grave({ stage, className }: { stage: 0 | 1 | 2; className?: string }) {
  const paths = useMemo(() => scene(stage).flatMap(d => gen.toPaths(d)), [stage]);
  const label = stage === 0 ? "A gravedigger leans on his shovel, waiting." : stage === 1 ? "The gravedigger has started digging." : "The grave is dug. The gravedigger is waiting.";
  return (
    <svg viewBox="0 0 400 215" className={className} role="img" aria-label={label}>
      {paths.map((p, i) => <path key={i} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill={p.fill ?? "none"} />)}
    </svg>
  );
}

export function graveStage(p: { status: string; today: string; start: string; checked_today: boolean | null; last: string | null }): 0 | 1 | 2 {
  if (p.today < p.start || p.checked_today) return 0;
  const [y1, m1, d1] = p.today.split("-").map(Number);
  const last = p.last ?? p.start;
  const [y2, m2, d2] = last.split("-").map(Number);
  const gap = Math.round((Date.UTC(y1, m1 - 1, d1) - Date.UTC(y2, m2 - 1, d2)) / 86400000);
  return !p.last ? (p.today > p.start ? 2 : 1) : gap >= 2 ? 2 : 1;
}
