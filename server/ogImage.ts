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

export const drawable = (...texts: string[]) => texts.every(t => [...t].every(ch => ch in glyphs("big")));

const width = (text: string, face: Face) => [...text].reduce((n, ch) => n + (glyphs(face)[ch]?.[0] ?? 0), 0);

function wrap(text: string, face: Face, max: number) {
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

export async function png(preview: Preview) {
  const header = new Uint8Array(13), view = new DataView(header.buffer);
  view.setUint32(0, W);
  view.setUint32(4, H);
  header.set([8, 3, 0, 0, 0], 8);
  const palette = new Uint8Array(64 * 3);
  for (let c = 0; c < 3; c++) for (let a = 0; a < 16; a++) {
    palette.set(BG.map((b, i) => Math.round(b + (INKS[c][i] - b) * (a / 15))), (c * 16 + a) * 3);
  }
  for (let a = 0; a < 16; a++) palette.set(GOLD.map((g, i) => Math.round(g + (INKS[INK][i] - g) * (a / 15))), (ON_GOLD * 16 + a) * 3);
  const zipped = new Response(new Blob([paint(preview)]).stream().pipeThrough(new CompressionStream("deflate")));
  return new Blob([
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header), chunk("PLTE", palette),
    chunk("IDAT", new Uint8Array(await zipped.arrayBuffer())), chunk("IEND", new Uint8Array()),
  ]);
}
