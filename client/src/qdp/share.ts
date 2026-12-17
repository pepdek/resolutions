import type { Pool } from "./api";
import { fmt } from "./dates";
import { drawTomb, INK, seedOf, TEAL } from "./Tomb";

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
  if (p.status === "dead") return `RIP my resolution: ${p.resolution}. ${headline(p)}`;
  if (p.status === "survived") return `${p.resolution}: done. ${headline(p)}`;
  return `My resolution: ${p.resolution}. ${headline(p)} Pick the day you think I quit:`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(/\s+/); const lines: string[] = []; let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

// 1080x1350 portrait card: hand-drawn stone on paper, drawn on canvas so it needs no server.
export async function cardBlob(p: Pool, bet?: string | null): Promise<Blob> {
  await Promise.all([document.fonts.load('64px "Young Serif"'), document.fonts.load('700 22px Cinzel'), document.fonts.load('13px Cinzel')]).catch(() => undefined);
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
  const x = c.getContext("2d")!;
  x.fillStyle = "#f3efe6"; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = INK; x.textAlign = "center";
  x.font = '60px "Young Serif"';
  const head = bet !== undefined ? (bet ? `I bet ${p.name} quits ${fmt(bet)}.` : `I bet ${p.name} makes it.`) : headline(p);
  const lines = wrap(x, head, 920).slice(0, 3);
  lines.forEach((l, i) => x.fillText(l, 540, 150 + i * 74));
  const dead = p.status === "dead";
  const e = dead
    ? { title: p.resolution, dates: `${fmt(p.start)} – ${fmt(p.died_on)}`, footer: p.winners?.[0] ? `${p.winners[0].name ?? "Someone"} called it` : undefined, top: `${p.name.toUpperCase()}'S` }
    : p.status === "survived"
      ? { title: "Nobody", dates: `${fmt(p.start)} – ${fmt(p.ends)}` }
      : { title: p.resolution, dates: `${fmt(p.start)} – ${bet ? `${fmt(bet)}?` : "?"}`, footer: bet !== undefined ? "Pick your date" : "Pick the date", top: `${p.name.toUpperCase()}'S` };
  drawTomb(x, e, seedOf(p.slug), 165, 160 + lines.length * 74, 2.5);
  x.fillStyle = TEAL; x.font = '40px "Young Serif"';
  x.fillText(poolUrl(p).replace(/^https?:\/\//, ""), 540, 1290);
  return new Promise(res => c.toBlob(b => res(b!), "image/png"));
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
