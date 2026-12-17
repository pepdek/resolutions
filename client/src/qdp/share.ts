import type { Pool } from "./api";
import { addDays, fmt } from "./dates";
import { INK, TEAL } from "./Tomb";
import { balancedLines } from "./text";

export const poolUrl = (p: { slug: string; handle?: string | null }) => `${location.origin}/${p.handle ? p.handle : `p/${p.slug}`}`;

export function headline(p: Pool, who: "you" | "them" | "me" = "me"): string {
  const doubters = p.bets - p.believers;
  if (p.status === "dead") { const w = p.winners?.[0]; return w ? `${w.name ?? "Someone anonymous"} called it.` : "Nobody called it."; }
  if (p.status === "survived") return `Made it. ${doubters} ${doubters === 1 ? "friend was" : "friends were"} wrong.`;
  if (!p.bets) return who === "me" ? "Nobody has bet against me yet." : "No bets yet.";
  const by = p.median ?? p.earliest;
  const subj = who === "you" ? "you quit" : who === "them" ? `${p.name} quits` : "I quit";
  const make = who === "you" ? "you make it" : who === "them" ? `${p.name} makes it` : "I make it";
  const a = doubters && by ? `${doubters} ${doubters === 1 ? "friend bets" : "friends bet"} ${subj} by ${fmt(by)}.` : "";
  const b = p.believers ? `${p.believers} ${p.believers === 1 ? "thinks" : "think"} ${make}.` : "";
  return [a, b].filter(Boolean).join(" ");
}

export function shareText(p: Pool): string {
  if (p.status === "dead") return `I quit "${p.resolution}". ${headline(p)} Go ahead, laugh.`;
  if (p.status === "survived") return `${p.resolution}: done. ${headline(p)}`;
  return `My resolution: ${p.resolution}. ${headline(p)} Pick the day you think I quit:`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  return balancedLines(text.split(/\s+/), t => ctx.measureText(t).width <= max);
}

// 1080x1350 portrait card: who, what, the odds, and the calendar of friends' picks.
function drawCal(x: CanvasRenderingContext2D, p: Pool, X: number, Y: number, Wd: number, Hd: number, mine?: string | null) {
  const G = 6, cw = (Wd - 6 * G) / 7;
  const cells: (string | null)[] = [];
  for (let i = 0; i < dowOf(p.start); i++) cells.push(null);
  for (let d = p.start; d <= p.ends; d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const rows = cells.length / 7, ch = (Hd - 36 - (rows - 1) * G) / rows;
  x.font = '700 22px "Figtree", sans-serif'; x.fillStyle = "#6b665c"; x.textAlign = "center";
  ["S", "M", "T", "W", "T", "F", "S"].forEach((l, i) => x.fillText(l, X + i * (cw + G) + cw / 2, Y + 20));
  const by = new Map<string, Pool["guesses"]>();
  for (const g of p.guesses) if (g.d) by.set(g.d, [...(by.get(g.d) ?? []), g]);
  const checked = new Set(p.days.map(d => d.d));
  cells.forEach((d, i) => {
    if (!d) return;
    const cx = X + (i % 7) * (cw + G), cy = Y + 36 + Math.floor(i / 7) * (ch + G);
    x.fillStyle = d === p.died_on ? "#d9d4c7" : checked.has(d) ? "#dcebe7" : "#fffdf8";
    x.fillRect(cx, cy, cw, ch);
    x.strokeStyle = d === mine ? TEAL : d === p.died_on ? INK : "#c9c2b2"; x.lineWidth = d === mine ? 4 : 1.5;
    x.strokeRect(cx + 0.75, cy + 0.75, cw - 1.5, ch - 1.5);
    x.fillStyle = INK; x.textAlign = "left"; x.font = '700 20px "Figtree", sans-serif';
    const n = Number(d.slice(8));
    x.fillText(n === 1 ? `1 ${d.slice(5, 7) === "02" ? "Feb" : d.slice(5, 7) === "01" ? "Jan" : "Dec"}` : String(n), cx + 7, cy + 24);
    if (d === p.died_on) { x.textAlign = "right"; x.fillText("QUIT", cx + cw - 7, cy + 24); }
    const list = by.get(d) ?? [];
    const r = Math.min(15, ch / 4.5);
    list.slice(0, 2).forEach((g, j) => {
      const ox = cx + 8 + r + j * (r * 2 + 4), oy = cy + ch - r - 7;
      x.beginPath(); x.arc(ox, oy, r, 0, Math.PI * 2); x.fillStyle = g.name ? TEAL : "#9a958a"; x.fill();
      x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `700 ${Math.round(r * 1.1)}px "Figtree", sans-serif`;
      x.fillText(g.name ? g.name.charAt(0).toUpperCase() : "?", ox, oy + r * 0.4);
    });
    if (list.length > 2) { x.fillStyle = INK; x.textAlign = "left"; x.font = '700 18px "Figtree", sans-serif'; x.fillText(`+${list.length - 2}`, cx + 14 + r * 4 + 6, cy + ch - r - 1); }
  });
}
const dowOf = (d: string) => { const [y, m, dd] = d.split("-").map(Number); return new Date(Date.UTC(y, m - 1, dd)).getUTCDay(); };

export async function cardBlob(p: Pool, bet?: string | null): Promise<Blob> {
  await Promise.all([document.fonts.load('60px "Young Serif"'), document.fonts.load('700 22px "Figtree"')]).catch(() => undefined);
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
  const x = c.getContext("2d")!;
  x.fillStyle = "#f3efe6"; x.fillRect(0, 0, 1080, 1350);
  x.textAlign = "left"; x.fillStyle = "#6b665c"; x.font = '30px "Figtree", sans-serif';
  x.fillText(`${p.name}'s resolution`, 70, 100);
  x.fillStyle = INK; x.font = '76px "Young Serif"';
  const res = wrap(x, p.resolution, 940).slice(0, 2);
  res.forEach((l, i) => x.fillText(l, 70, 190 + i * 86));
  let y = 190 + res.length * 86 + 10;
  const head = bet !== undefined ? (bet ? `I bet ${p.name} quits ${fmt(bet)}.` : `I bet ${p.name} makes it.`) : headline(p);
  x.fillStyle = TEAL; x.font = '44px "Young Serif"';
  wrap(x, head, 940).slice(0, 2).forEach((l, i) => x.fillText(l, 70, y + i * 54));
  y += 90;
  drawCal(x, p, 70, y, 940, 1190 - y, bet ?? null);
  x.fillStyle = INK; x.font = '36px "Young Serif"'; x.textAlign = "left";
  x.fillText(p.status === "alive" ? "Pick the day. It's free." : "Start your own pool", 70, 1275);
  x.fillStyle = "#6b665c"; x.font = '28px "Figtree", sans-serif'; x.textAlign = "right";
  x.fillText(poolUrl(p).replace(/^https?:\/\//, ""), 1010, 1275);
  return new Promise(res2 => c.toBlob(b => res2(b!), "image/png"));
}

// 1080x1920 story image for Instagram and TikTok. The bottom 260px stay clear for their buttons.
export async function storyBlob(p: Pool, bet?: string | null): Promise<Blob> {
  await Promise.all([document.fonts.load('80px "Young Serif"'), document.fonts.load('700 22px "Figtree"')]).catch(() => undefined);
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
  const x = c.getContext("2d")!;
  x.fillStyle = "#f3efe6"; x.fillRect(0, 0, 1080, 1920);
  x.textAlign = "left"; x.fillStyle = "#6b665c"; x.font = '34px "Figtree", sans-serif';
  x.fillText(`${p.name}'s resolution`, 80, 200);
  x.fillStyle = INK; x.font = '92px "Young Serif"';
  const res = wrap(x, p.resolution, 920).slice(0, 3);
  res.forEach((l, i) => x.fillText(l, 80, 310 + i * 104));
  let y = 310 + res.length * 104 + 10;
  const head = bet !== undefined ? (bet ? `I bet ${p.name} quits ${fmt(bet)}.` : `I bet ${p.name} makes it.`)
    : p.status === "alive" ? `When will I quit? Pick the day.` : headline(p);
  x.fillStyle = TEAL; x.font = '54px "Young Serif"';
  const hl = wrap(x, head, 920).slice(0, 2);
  hl.forEach((l, i) => x.fillText(l, 80, y + i * 64));
  y += hl.length * 64 + 50;
  drawCal(x, p, 80, y, 920, Math.min(900, 1420 - y), bet ?? null);
  // Sticker-style call to action, where people expect to tap a link sticker.
  const sy = 1500;
  x.save(); x.translate(540, sy + 70); x.rotate(-0.03);
  x.fillStyle = "#fffdf8"; x.strokeStyle = INK; x.lineWidth = 4;
  x.beginPath(); x.roundRect(-380, -70, 760, 140, 20); x.fill(); x.stroke();
  x.fillStyle = INK; x.textAlign = "center"; x.font = '52px "Young Serif"';
  x.fillText(p.status === "alive" ? "Pick my quit day" : "Start your own pool", 0, 0);
  x.fillStyle = "#6b665c"; x.font = '30px "Figtree", sans-serif';
  x.fillText(poolUrl(p).replace(/^https?:\/\//, ""), 0, 46);
  x.restore();
  return new Promise(res2 => c.toBlob(b => res2(b!), "image/png"));
}

export function betText(p: Pool, bet: string | null): string {
  return bet ? `I bet ${p.name} quits "${p.resolution}" on ${fmt(bet)}. Think you know better?` : `I bet ${p.name} actually sticks with "${p.resolution}". Prove me wrong.`;
}

export async function shareCard(p: Pool, bet?: string | null): Promise<"shared" | "copied" | "downloaded"> {
  const url = poolUrl(p);
  const text = bet !== undefined ? `${bet ? `I bet ${p.name} quits their resolution on ${fmt(bet)}` : `I bet ${p.name} sticks with their resolution`}: ${p.resolution}. Pick your date:` : shareText(p);
  const blob = await cardBlob(p, bet);
  const file = new File([blob], `resolution-${p.slug}.png`, { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: `${text} ${url}` }); return "shared"; }
  } catch { /* user closed the sheet */ return "shared"; }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file.name });
  a.click();
  await copy(`${text} ${url}`);
  return "downloaded";
}

export async function shareLink(p: Pool): Promise<"shared" | "copied"> {
  const url = poolUrl(p); const text = shareText(p);
  try {
    if (navigator.share) { await navigator.share({ text, url }); return "shared"; }
  } catch { return "shared"; }
  await copy(`${text} ${url}`);
  return "copied";
}

export async function copy(t: string) {
  try { await navigator.clipboard.writeText(t); } catch {
    const ta = Object.assign(document.createElement("textarea"), { value: t });
    document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
  }
}

// Duolingo's trick: remind them at the time they showed up last.
export function reminderIcs(p: Pool): string {
  const at = p.last_at ? new Date(p.last_at) : new Date();
  const start = new Date(); start.setHours(at.getHours(), at.getMinutes(), 0, 0);
  if (start < new Date()) start.setDate(start.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  const local = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const end = new Date(start.getTime() + 5 * 60000);
  const url = poolUrl(p);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Resolutions With Friends//Pool//EN", "BEGIN:VEVENT",
    `UID:${p.slug}-daily@resolutionswithfriends.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART:${local(start)}`, `DTEND:${local(end)}`, `RRULE:FREQ=DAILY;UNTIL=${p.ends.replace(/-/g, "")}T235959`,
    `SUMMARY:Check in: ${p.resolution.replace(/[,;\n]/g, " ")}`,
    `DESCRIPTION:One tap keeps it alive. ${url}`, `URL:${url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", "DESCRIPTION:Check in for today", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadIcs(p: Pool) {
  const blob = new Blob([reminderIcs(p)], { type: "text/calendar" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "resolution-reminder.ics" });
  a.click();
}
