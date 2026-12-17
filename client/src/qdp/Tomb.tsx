import { useMemo } from "react";
import rough from "roughjs";
import type { Drawable } from "roughjs/bin/core";

// One hand-drawn tombstone, sketched with roughjs so no two look identical.
// The seed keeps each stone stable between renders.
export const INK = "#1d1b18";
export const TEAL = "#13756d";
export const STONE = "#d9d4c7";

const gen = rough.generator();
const W = 300, H = 340;

function drawables(seed: number): Drawable[] {
  const s = (n: number) => seed * 7 + n;
  const base = { roughness: 1.3, bowing: 1.2, stroke: INK, strokeWidth: 2.2 };
  return [
    gen.path("M52 292 L52 132 C52 46 248 46 248 132 L248 292 Z", {
      ...base, seed: s(1), fill: STONE, fillStyle: "hachure", hachureGap: 7, hachureAngle: -50, fillWeight: 1.1,
    }),
    gen.path("M4 294 Q 90 284 150 292 T 296 290", { ...base, seed: s(2), strokeWidth: 2.6 }),
    // grass
    gen.path("M12 292 l-5 -14 M18 292 l2 -17 M44 293 l6 -13 M258 292 l-5 -15 M264 292 l3 -20 M271 293 l8 -13", { ...base, seed: s(3), stroke: TEAL, strokeWidth: 2 }),
    // a crack, because stones crack
    gen.path("M226 78 l-8 14 l7 7 l-9 12", { ...base, seed: s(4), strokeWidth: 1.4, roughness: 0.8 }),
    // a single flower someone left
    gen.path("M30 292 C 32 272 26 262 31 250", { ...base, seed: s(5), stroke: TEAL, strokeWidth: 2 }),
    gen.circle(31, 244, 13, { ...base, seed: s(6), fill: TEAL, fillStyle: "solid", stroke: TEAL }),
  ];
}

function wrap(text: string, max: number): string[] {
  const words = text.toUpperCase().split(/\s+/); const out: string[] = []; let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (t.length > max && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  if (out.length > 3) { out.length = 3; out[2] = out[2].replace(/\s*\S*$/, "…"); }
  return out;
}

export type Engraving = { title: string; dates: string; footer?: string; top?: string };

function layout(e: Engraving) {
  const lines = wrap(e.title, 13);
  const size = lines.length > 2 ? 17 : lines.some(l => l.length > 10) ? 19 : 22;
  const startY = 150 - (lines.length - 1) * 6;
  return { lines, size, startY, datesY: startY + lines.length * (size + 6) + 14 };
}

export function Tomb({ e, seed = 1, className, tilt = -2 }: { e: Engraving; seed?: number; className?: string; tilt?: number }) {
  const paths = useMemo(() => drawables(seed).flatMap(d => gen.toPaths(d)), [seed]);
  const { lines, size, startY, datesY } = layout(e);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img"
      aria-label={`Tombstone: ${e.top ?? "Here lies"} ${e.title}, ${e.dates}${e.footer ? `, ${e.footer}` : ""}`}>
      <g transform={`rotate(${tilt} 150 292)`}>
        {paths.map((p, i) => <path key={i} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill={p.fill ?? "none"} />)}
        <g fontFamily="Cinzel, serif" fill={INK} textAnchor="middle">
          <text x="150" y="112" fontSize="13" letterSpacing="3">{e.top ?? "HERE LIES"}</text>
          {lines.map((l, i) => <text key={i} x="150" y={startY + i * (size + 6)} fontSize={size} fontWeight="700">{l}</text>)}
          <text x="150" y={datesY} fontSize="14" letterSpacing="1.5">{e.dates.toUpperCase()}</text>
          {e.footer && <text x="150" y={datesY + 26} fontSize="12" letterSpacing="1.5" fill={TEAL} fontWeight="700">{e.footer.toUpperCase()}</text>}
        </g>
      </g>
    </svg>
  );
}

// Same stone, drawn onto a canvas for share images.
export function drawTomb(ctx: CanvasRenderingContext2D, e: Engraving, seed: number, x: number, y: number, scale: number) {
  const rc = rough.canvas(ctx.canvas);
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.translate(150, 292); ctx.rotate((-2 * Math.PI) / 180); ctx.translate(-150, -292);
  drawables(seed).forEach(d => rc.draw(d));
  const { lines, size, startY, datesY } = layout(e);
  ctx.fillStyle = INK; ctx.textAlign = "center";
  ctx.font = '13px Cinzel'; ctx.fillText(e.top ?? "HERE LIES", 150, 112);
  ctx.font = `700 ${size}px Cinzel`; lines.forEach((l, i) => ctx.fillText(l, 150, startY + i * (size + 6)));
  ctx.font = '14px Cinzel'; ctx.fillText(e.dates.toUpperCase(), 150, datesY);
  if (e.footer) { ctx.fillStyle = TEAL; ctx.font = '700 12px Cinzel'; ctx.fillText(e.footer.toUpperCase(), 150, datesY + 26); }
  ctx.restore();
}

export const seedOf = (slug: string) => [...slug].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 9973;
