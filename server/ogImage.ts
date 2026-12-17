/**
 * The link-preview picture for one resolution, drawn into an 8-bit palette PNG.
 * Glyphs are pre-rasterised (scripts/glyphs.py), so this needs no canvas, fonts or wasm
 * and stays cheap enough for a Worker.
 */
import atlas from "./glyphs.json";

type Glyph = [advance: number, left: number, top: number, w: number, h: number, alpha: string];
type Face = keyof typeof atlas;
const glyphs = (f: Face) => atlas[f].g as unknown as Record<string, Glyph>;

const W = 1200, H = 630, PAD = 60;
const BG = [243, 239, 230], INKS = [[29, 27, 24], [107, 102, 92], [19, 117, 109]];
const GOLD = [242, 193, 78];
const INK = 0, MUTED = 1, BLUE = 2;
/** A fourth ramp runs from gold to ink, for type set on the founding member's gold. */
const ON_GOLD = 3;
/** A fifth ramp runs from teal to paper, for letters inside teal circles. */
const ON_TEAL = 4;

export const drawable = (...texts: string[]) => texts.every(t => [...t].every(ch => ch in glyphs("big")));

const width = (text: string, face: Face) => [...text].reduce((n, ch) => n + (glyphs(face)[ch]?.[0] ?? 0), 0);

function wrap(text: string, face: Face, max: number) {
  const lines = wrapRaw(text, face, max);
  // Never leave one word alone on the last line.
  const n = lines.length;
  if (n > 1 && !lines[n - 1].includes(" ")) {
    const prev = lines[n - 2].split(" ");
    if (prev.length > 2) {
      const moved = `${prev[prev.length - 1]} ${lines[n - 1]}`;
      if (width(moved, face) <= max) { prev.pop(); lines[n - 2] = prev.join(" "); lines[n - 1] = moved; }
    }
  }
  return lines;
}

function wrapRaw(text: string, face: Face, max: number) {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const next = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && width(next, face) <= max) lines[lines.length - 1] = next;
    else {
      // Break a single word that is wider than the picture.
      let cur = "";
      for (const ch of word) {
        if (cur && width(cur + ch, face) > max) { lines.push(cur); cur = ch; } else cur += ch;
      }
      lines.push(cur);
    }
  }
  return lines;
}

function text(px: Uint8Array, s: string, face: Face, x: number, baseline: number, color: number) {
  for (const ch of s) {
    const g = glyphs(face)[ch];
    if (!g) continue;
    const [advance, left, top, w, h, data] = g;
    if (data) {
      const bits = atob(data), x0 = Math.round(x) + left, y0 = baseline + top;
      for (let i = 0; i < w * h; i++) {
        const byte = bits.charCodeAt(i >> 1), a = i & 1 ? byte & 15 : byte >> 4;
        const cx = x0 + (i % w), cy = y0 + Math.floor(i / w);
        if (a && cx >= 0 && cx < W && cy >= 0 && cy < H) px[cy * (W + 1) + 1 + cx] = color * 16 + a;
      }
    }
    x += advance;
  }
}

/** Large type when it fits in two lines, smaller otherwise. */
function headline(s: string) {
  const big = wrap(s, "big", W - PAD * 2);
  if (big.length <= 2) return { face: "big" as const, lines: big, step: 72 };
  const small = wrap(s, "small", W - PAD * 2);
  if (small.length > 3) {
    small.length = 3;
    small[2] = `${small[2].slice(0, -1)}…`;
  }
  return { face: "small" as const, lines: small, step: 54 };
}

export type Preview = { founder?: boolean; top: string; lead: string; goal: string; middle: string; price: string; cta?: string };

export function paint({ founder, top, lead, goal, middle, price, cta }: Preview) {
  // Each row starts with PNG's filter byte, left at 0.
  const px = new Uint8Array((W + 1) * H);
  if (founder) {
    const end = PAD + Math.ceil(width(top, "body")) + 14;
    for (let row = 30; row < 80; row++) px.fill(ON_GOLD * 16, row * (W + 1) + 1 + PAD - 14, row * (W + 1) + 1 + end);
    text(px, top, "body", PAD, 66, ON_GOLD);
    text(px, "Founding member", "body", end + 18, 66, INK);
  } else text(px, top, "body", PAD, 66, MUTED);
  text(px, "resolutionswithfriends.com", "body", W - PAD - width("resolutionswithfriends.com", "body"), 66, MUTED);
  let y = 140;
  text(px, lead, "body", PAD, y, INK);
  const g = headline(goal);
  y += 6;
  for (const line of g.lines) text(px, line, g.face, PAD, (y += g.step), INK);
  if (middle) text(px, middle, "body", PAD, (y += 76), MUTED);
  if (price) {
    const p = headline(price);
    y += 6;
    for (const line of p.lines) {
      text(px, line, p.face, PAD, (y += p.step), INK);
      const end = Math.min(W - PAD, PAD + width(line, p.face));
      for (let row = y + 9; row < y + 16 && row < H; row++) px.fill(BLUE * 16 + 15, row * (W + 1) + 1 + PAD, row * (W + 1) + 1 + end);
    }
  }
  // Short entries leave room for the question that gets people to reply.
  if (price && y < 500) text(px, cta ?? "What would you trade?", "small", PAD, H - 50, BLUE);
  return px;
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});

function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(data.length + 12), view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  let c = 0xffffffff;
  for (let i = 4; i < data.length + 8; i++) c = CRC[(c ^ out[i]) & 255] ^ (c >>> 8);
  view.setUint32(data.length + 8, (c ^ 0xffffffff) >>> 0);
  return out;
}

export async function png(preview: Preview) { return encode(paint(preview)); }

// ---- Pool card: who, what, the odds, and a calendar with friends' picks on their dates ----
export type PoolCard = {
  name: string; resolution: string; odds: string; cta: string; status: string;
  start: string; ends: string; diedOn: string | null;
  bets: { initial: string; anon: boolean; d: string }[]; checked: string[];
};

function rect(px: Uint8Array, x0: number, y0: number, w: number, h: number, v: number) {
  for (let y = Math.max(0, y0); y < Math.min(H, y0 + h); y++) px.fill(v, y * (W + 1) + 1 + Math.max(0, x0), y * (W + 1) + 1 + Math.min(W, x0 + w));
}
function box(px: Uint8Array, x: number, y: number, w: number, h: number, line: number) {
  rect(px, x, y, w, 1, line); rect(px, x, y + h - 1, w, 1, line); rect(px, x, y, 1, h, line); rect(px, x + w - 1, y, 1, h, line);
}
function disc(px: Uint8Array, cx: number, cy: number, r: number, ramp: number) {
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy), a = Math.max(0, Math.min(15, Math.round((r + 0.5 - d) * 15)));
    if (a) px[y * (W + 1) + 1 + x] = ramp * 16 + a;
  }
}
const addDays = (d: string, n: number) => { const [y, m, dd] = d.split("-").map(Number); return new Date(Date.UTC(y, m - 1, dd + n)).toISOString().slice(0, 10); };
const dow = (d: string) => { const [y, m, dd] = d.split("-").map(Number); return new Date(Date.UTC(y, m - 1, dd)).getUTCDay(); };

export function paintPool(c: PoolCard) {
  const px = new Uint8Array((W + 1) * H);
  // Left: words.
  const LW = 500;
  text(px, "Resolutions With Friends", "tiny", PAD, 62, MUTED);
  text(px, `${c.name}'s resolution`, "body", PAD, 128, MUTED);
  let face: Face = "big", lines = wrap(c.resolution, "big", LW), step = 70;
  if (lines.length > 3) { face = "small"; lines = wrap(c.resolution, "small", LW); step = 50; }
  if (lines.length > 4) { lines.length = 4; lines[3] = `${lines[3].replace(/\s*\S*$/, "")}…`; }
  let y = 140;
  for (const l of lines) text(px, l, face, PAD, (y += step), INK);
  const odds = wrap(c.odds, "mid", LW).slice(0, 3);
  y += 22;
  for (const l of odds) text(px, l, "mid", PAD, (y += 44), INK);
  text(px, c.cta, "mid", PAD, H - 58, BLUE);
  const ctaW = Math.min(LW, width(c.cta, "mid"));
  rect(px, PAD, H - 46, Math.round(ctaW), 4, BLUE * 16 + 15);

  // Right: the calendar.
  const CX = 610, CW = 530, G = 4, cw = Math.floor((CW - 6 * G) / 7);
  const days: (string | null)[] = [];
  for (let i = 0; i < dow(c.start); i++) days.push(null);
  for (let d = c.start; d <= c.ends; d = addDays(d, 1)) days.push(d);
  while (days.length % 7) days.push(null);
  const rows = days.length / 7, top = 70, ch = Math.floor((H - top - 30 - (rows - 1) * G) / rows);
  ["S", "M", "T", "W", "T", "F", "S"].forEach((l, i) => text(px, l, "micro", CX + i * (cw + G) + cw / 2 - 4, top - 10, MUTED));
  const byDay = new Map<string, PoolCard["bets"]>();
  for (const b of c.bets) byDay.set(b.d, [...(byDay.get(b.d) ?? []), b]);
  const checked = new Set(c.checked);
  days.forEach((d, i) => {
    if (!d) return;
    const x = CX + (i % 7) * (cw + G), yy = top + Math.floor(i / 7) * (ch + G);
    if (d === c.diedOn) rect(px, x, yy, cw, ch, MUTED * 16 + 5);
    else if (checked.has(d)) rect(px, x, yy, cw, ch, BLUE * 16 + 3);
    else rect(px, x, yy, cw, ch, 0);
    box(px, x, yy, cw, ch, (d === c.diedOn ? INK : MUTED) * 16 + (d === c.diedOn ? 15 : 5));
    const label = d.slice(8) === "01" ? `${Number(d.slice(8))} ${d.slice(5, 7) === "01" ? "Jan" : d.slice(5, 7) === "02" ? "Feb" : "Dec"}` : String(Number(d.slice(8)));
    text(px, label, "micro", x + 5, yy + 15, INK);
    if (d === c.diedOn) text(px, "QUIT", "micro", x + cw - 36, yy + 15, INK);
    const list = byDay.get(d) ?? [];
    const r = Math.min(11, Math.floor(ch / 4));
    list.slice(0, 2).forEach((b, j) => {
      const cx = x + 5 + r + j * (r * 2 + 3), cy = yy + ch - r - 4;
      disc(px, cx, cy, r, b.anon ? MUTED : BLUE);
      const ch0 = b.anon ? "?" : b.initial;
      text(px, ch0, "micro", cx - width(ch0, "micro") / 2, cy + 5, ON_TEAL);
    });
    if (list.length > 2) text(px, `+${list.length - 2}`, "micro", x + 5 + 4 * r + 8, yy + ch - r + 1, INK);
  });
  return px;
}

export async function poolPng(c: PoolCard) { return encode(paintPool(c)); }

async function encode(px: Uint8Array<ArrayBuffer>) {
  const header = new Uint8Array(13), view = new DataView(header.buffer);
  view.setUint32(0, W);
  view.setUint32(4, H);
  header.set([8, 3, 0, 0, 0], 8);
  const palette = new Uint8Array(80 * 3);
  for (let c = 0; c < 3; c++) for (let a = 0; a < 16; a++) {
    palette.set(BG.map((b, i) => Math.round(b + (INKS[c][i] - b) * (a / 15))), (c * 16 + a) * 3);
  }
  for (let a = 0; a < 16; a++) palette.set(GOLD.map((g, i) => Math.round(g + (INKS[INK][i] - g) * (a / 15))), (ON_GOLD * 16 + a) * 3);
  // Teal to paper: a = 0 is solid teal, a = 15 is paper.
  for (let a = 0; a < 16; a++) palette.set(INKS[BLUE].map((t, i) => Math.round(t + (BG[i] - t) * (a / 15))), (ON_TEAL * 16 + a) * 3);
  const zipped = new Response(new Blob([px]).stream().pipeThrough(new CompressionStream("deflate")));
  return new Blob([
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header), chunk("PLTE", palette),
    chunk("IDAT", new Uint8Array(await zipped.arrayBuffer())), chunk("IEND", new Uint8Array()),
  ]);
}
