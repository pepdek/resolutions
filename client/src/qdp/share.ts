import type { Pool } from "./api";
import { fmt } from "./dates";

export const poolUrl = (slug: string) => `${location.origin}/p/${slug}`;

export function headline(p: Pool): string {
  if (p.status === "dead") {
    const w = p.winners?.[0];
    return w ? `${w.name} called it.` : "Nobody saw it coming.";
  }
  if (p.status === "survived") return `${p.bets - p.believers} friends were wrong.`;
  if (!p.bets) return "Nobody's bet against me yet.";
  const by = p.median ?? p.earliest;
  const doubters = p.bets - p.believers;
  if (!doubters || !by) return `${p.bets} friends think I'll make it.`;
  return `${doubters} ${doubters === 1 ? "friend thinks" : "friends think"} I'm done by ${fmt(by)}.`;
}

export function shareText(p: Pool): string {
  if (p.status === "dead") return `Here lies my resolution: "${p.resolution}". ${headline(p)}`;
  if (p.status === "survived") return `I made it. "${p.resolution}". ${headline(p)}`;
  return `"${p.resolution}." ${headline(p)} Bet on when I quit:`;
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

// 1080x1350 portrait card, drawn on canvas so it works offline and needs no server.
export async function cardBlob(p: Pool): Promise<Blob> {
  await Promise.all([
    document.fonts.load('96px "Pirata One"'),
    document.fonts.load('64px "Archivo Black"'),
  ]).catch(() => undefined);
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
  const x = c.getContext("2d")!;
  x.fillStyle = "#0a0a0a"; x.fillRect(0, 0, 1080, 1350);
  x.strokeStyle = "#f2efe6"; x.lineWidth = 6; x.strokeRect(36, 36, 1008, 1278);
  x.fillStyle = "#f2efe6"; x.textAlign = "center";
  x.font = '64px "Pirata One"'; x.fillText("Resolutions With Friends", 540, 140);
  const dead = p.status === "dead";
  x.fillStyle = dead ? "#ff3b1f" : "#d4ff3a";
  x.font = '40px "Archivo Black"';
  x.fillText(dead ? "HERE LIES" : p.status === "survived" ? "UNKILLABLE" : "THE DEATH POOL IS OPEN", 540, 260);
  x.fillStyle = "#f2efe6"; x.font = '96px "Pirata One"';
  const lines = wrap(x, `“${p.resolution}”`, 900).slice(0, 4);
  lines.forEach((l, i) => x.fillText(l, 540, 400 + i * 110));
  let y = 400 + lines.length * 110 + 40;
  x.font = '34px "Archivo Black"'; x.fillStyle = "#9a978f";
  const sub = dead ? `${fmt(p.start)} – ${fmt(p.died_on)} · ${p.days_alive} days` : `${p.name} · day ${p.days_alive}`;
  x.fillText(sub.toUpperCase(), 540, y);
  y += 150;
  x.fillStyle = "#f2efe6"; x.font = '60px "Archivo Black"';
  wrap(x, headline(p), 900).forEach((l, i) => x.fillText(l, 540, y + i * 76));
  x.fillStyle = "#d4ff3a"; x.font = '36px "Archivo Black"';
  x.fillText(p.status === "alive" ? "PLACE YOUR BET" : "START YOUR OWN", 540, 1190);
  x.fillStyle = "#9a978f"; x.font = '30px "Archivo Black"';
  x.fillText(`resolutionswithfriends.com/p/${p.slug}`, 540, 1250);
  return new Promise(res => c.toBlob(b => res(b!), "image/png"));
}

export async function shareCard(p: Pool): Promise<"shared" | "copied" | "downloaded"> {
  const url = poolUrl(p.slug); const text = shareText(p);
  const blob = await cardBlob(p);
  const file = new File([blob], `death-pool-${p.slug}.png`, { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: `${text} ${url}` }); return "shared"; }
  } catch { /* user closed the sheet */ return "shared"; }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file.name });
  a.click();
  await copy(`${text} ${url}`);
  return "downloaded";
}

export async function shareLink(p: Pool): Promise<"shared" | "copied"> {
  const url = poolUrl(p.slug); const text = shareText(p);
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
  const url = poolUrl(p.slug);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Resolutions With Friends//Death Pool//EN", "BEGIN:VEVENT",
    `UID:${p.slug}-daily@resolutionswithfriends.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART:${local(start)}`, `DTEND:${local(end)}`, `RRULE:FREQ=DAILY;UNTIL=${p.ends.replace(/-/g, "")}T235959`,
    `SUMMARY:☠ Prove you're alive: ${p.resolution.replace(/[,;\n]/g, " ")}`,
    `DESCRIPTION:One tap. Your friends are betting against you. ${url}`, `URL:${url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", "DESCRIPTION:Still alive?", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadIcs(p: Pool) {
  const blob = new Blob([reminderIcs(p)], { type: "text/calendar" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "stay-alive.ics" });
  a.click();
}
