// Link previews for pool pages (/p/<code> and /<custom-link>), so a pool posted on X or texted
// shows the person's resolution and the odds instead of the generic site card.
import { drawable, png, type Preview } from "./ogImage";

const SITE = "https://resolutionswithfriends.com";
const API = "https://hlzfojfxtyvohpdozrqg.supabase.co/rest/v1/rpc/get_pool";
const KEY = "sb_publishable_rSVh8oson3bl0XG0gzoUvw_uVmWnO1A";
const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (d?: string | null) => { if (!d) return ""; const [, m, day] = d.split("-").map(Number); return `${M[m - 1]} ${day}`; };
const esc = (v: string) => v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

type Pool = { slug: string; handle: string | null; name: string; resolution: string; status: string; died_on: string | null;
  bets: number; believers: number; median: string | null; earliest: string | null; winners: { name: string | null }[] | null; ends: string };

async function get(key: string): Promise<Pool | null> {
  const r = await fetch(API, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_slug: key }) });
  return r.ok ? (await r.json()) as Pool | null : null;
}

function words(p: Pool) {
  const doubters = p.bets - p.believers;
  if (p.status === "dead") {
    const w = p.winners?.[0]?.name;
    return { title: `Here lies ${p.name}'s resolution: ${p.resolution}`, odds: w ? `${w} called it.` : `Died ${fmt(p.died_on)}.`, cta: "Start your own pool" };
  }
  if (p.status === "survived") return { title: `${p.name} made it: ${p.resolution}`, odds: `${doubters} friends were wrong.`, cta: "Start your own pool" };
  const by = p.median ?? p.earliest;
  const odds = p.bets && doubters && by ? `${doubters} ${doubters === 1 ? "friend bets" : "friends bet"} they quit by ${fmt(by)}.` : "No bets yet. Be the first.";
  return { title: `${p.name}: ${p.resolution}. When will they quit?`, odds, cta: "Pick a date. It's free." };
}

function card(p: Pool): Preview | null {
  const w = words(p);
  const c: Preview = {
    top: p.status === "dead" ? "Here lies" : "When will they quit?",
    lead: p.status === "dead" ? `${p.name}'s resolution` : `${p.name} will`,
    goal: p.resolution, middle: "", price: w.odds, cta: w.cta,
  };
  return drawable(c.lead, c.goal, c.price, c.cta ?? "") ? c : null;
}

export async function poolImage(key: string): Promise<Response | null> {
  const p = await get(key);
  const c = p && card(p);
  if (!c) return null;
  return new Response(await png(c), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=300" } });
}

/** index.html with this pool's preview text and picture, or null if there is no such pool. */
export async function renderPoolPage(key: string, template: Response): Promise<Response | null> {
  const p = await get(key).catch(() => null);
  if (!p) return null;
  const w = words(p);
  const title = esc(w.title), description = esc(`${w.odds} ${w.cta}`);
  const url = `${SITE}/${p.handle ?? `p/${p.slug}`}`;
  const version = encodeURIComponent(`${p.status}-${p.bets}-${p.median ?? ""}`);
  let html = (await template.text())
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(/(<meta (?:name|property)="(?:og:|twitter:)?title" content=")[^"]*/g, (_, a) => a + title)
    .replace(/(<meta (?:name|property)="(?:og:|twitter:)?description" content=")[^"]*/g, (_, a) => a + description)
    .replace(/(<meta property="og:url" content=")[^"]*/, (_, a) => a + url);
  if (card(p)) html = html.replace(/(<meta property="og:image" content=")[^"]*/, (_, a) => `${a}${SITE}/og/pool/${p.slug}.png?v=${version}`);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

// Single-segment paths the app itself uses; anything else may be a custom pool link.
const RESERVED = new Set(["start", "p", "r", "join", "make", "terms", "privacy", "api", "about", "wall", "admin", "guide", "guides", "settings",
  "login", "help", "blog", "week", "code", "how-it-works", "ideas", "quitters-day", "changelog", "store", "agent", "assets", "favicon", "robots",
  "sitemap", "index", "404", "og", "cal"]);
export function poolKey(pathname: string): string | null {
  const m = pathname.match(/^\/p\/([a-z0-9]{4,12})\/?$/i) ?? pathname.match(/^\/([a-z0-9][a-z0-9-]{1,18}[a-z0-9])\/?$/i);
  if (!m) return null;
  return RESERVED.has(m[1].toLowerCase()) ? null : m[1].toLowerCase();
}
