// Quit-Date Pool: thin client for the Supabase RPCs and the reveal function.
const URL_ = "https://hlzfojfxtyvohpdozrqg.supabase.co";
const KEY = "sb_publishable_rSVh8oson3bl0XG0gzoUvw_uVmWnO1A";
export const BUY = {
  unmask: "https://buy.stripe.com/dRm28r6FH64c0TO6ty9Zm0p",
  shield: "https://buy.stripe.com/5kQ6oHfcd64cauog489Zm0n",
  handle: "https://buy.stripe.com/8x25kD7JL2S06e88BG9Zm0o",
};
export const QUITTERS_DAY = "2027-01-08";
export const FINISH = "2027-02-15";

export type Pool = {
  slug: string; name: string; resolution: string; start: string; ends: string;
  status: "alive" | "dead" | "survived"; died_on: string | null; today: string;
  streak: number; last: string | null; checked_today: boolean | null; days_alive: number;
  nudges: number; bets: number; believers: number; earliest: string | null; median: string | null;
  hist: { d: string; n: number }[]; is_owner: boolean; revealed: boolean;
  guesses: { name: string | null; x?: string | null; anon: boolean; d: string | null }[]; x: string | null;
  days: { d: string; k: "checkin" | "shield" }[]; handle: string | null; shields: number; shields_left: number; anons: number;
  winners: { name: string | null; d?: string; off?: number }[] | null; last_at: string | null;
};

export type OpenStats = {
  today: string; launched: string; pools: number; pools_today: number; alive: number; quit: number; survived: number;
  picks: number; picks_today: number; pools_with_picks: number; anon_picks: number; emails: number; x_hosts: number;
  public_pools: number; checkins: number; checked_today: number; median_kept: number | null; top_quit_day: string | null;
  never_picks: number; revenue: number; paying_pools: number; by_sku: Record<string, { n: number; usd: number }>;
  visitors: number; visitors_today: number; start_visitors: number;
  series: { d: string; visitors: number; pools: number; picks: number; checkins: number; revenue: number }[];
};

export type Grave = { slug: string; name: string; resolution: string; start: string; died_on: string; days_alive: number; bets: number; closest: number | null };
export type Wall = { dead: Grave[]; stats: { alive: number; dead: number; survived: number; bets: number; died_today: number; today: string } };

const ERRORS: Record<string, string> = {
  pool_closed: "Betting is closed on this one.",
  email: "That email doesn't look right.",
  bad_date: "Pick a date between today and Feb 15.",
  not_owner: "That's not your pool.",
  not_started: "It starts Jan 1. Check-ins open then.",
  season_over: "This season is over.",
  no_pool: "That pool doesn't exist.",
};

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const body: any = await r.json().catch(() => null);
  if (!r.ok) {
    const msg = String(body?.message ?? "");
    const code = msg.includes("email") || msg.includes("guesses_email_check") ? "email" : Object.keys(ERRORS).find(k => msg.includes(k));
    throw new Error(code ? ERRORS[code] : "Something broke on our end. Try again.");
  }
  return body as T;
}

/** "@Pep_Dekker", "x.com/pep_dekker" or "pep_dekker" all become "pep_dekker"; anything else becomes null. */
export function cleanX(v: string): string | null {
  const h = v.trim().replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, "").replace(/^@/, "").split(/[/?#]/)[0];
  return /^[A-Za-z0-9_]{1,15}$/.test(h) ? h : null;
}
const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Los_Angeles";

export const api = {
  create: (name: string, resolution: string, startNow: boolean, onWall: boolean, x: string) =>
    rpc<{ slug: string; token: string }>("create_pool", { p_name: name, p_resolution: resolution, p_tz: tz(), p_start_now: startNow, p_on_wall: onWall, p_x: cleanX(x) }),
  wall: () => rpc<Wall>("wall_feed", {}),
  leaderboard: () => rpc<import("./Landing").Row[]>("leaderboard", {}),
  get: (slug: string, token?: string | null) => rpc<Pool | null>("get_pool", { p_slug: slug, p_token: token ?? null }),
  bet: (slug: string, name: string, quitOn: string | null, anon: boolean, email: string, x: string) =>
    rpc<Pool>("place_bet", { p_slug: slug, p_device: device(), p_name: name, p_quit_on: quitOn, p_anon: anon, p_email: email || null, p_x: anon ? null : cleanX(x) }),
  open: () => rpc<OpenStats>("open_stats", {}),
  handleAvailable: (h: string) => rpc<boolean>("handle_available", { p_handle: h }),
  checkIn: (slug: string, token: string) => rpc<Pool>("check_in", { p_slug: slug, p_token: token }),
  quit: (slug: string, token: string) => rpc<Pool>("quit_pool", { p_slug: slug, p_token: token }),
  nudge: (slug: string) => rpc<Pool>("nudge", { p_slug: slug, p_device: device() }),
  async redeem(slug: string, token: string): Promise<{ ok?: boolean; results?: Record<string, string[]>; error?: string }> {
    const r = await fetch(`${URL_}/functions/v1/redeem`, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ slug, token }),
    });
    return (await r.json().catch(() => ({ error: "network" }))) as { ok?: boolean; results?: Record<string, string[]>; error?: string };
  },
};

// Browser storage is a convenience only; every read is guarded.
export const store = {
  get(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
let mem = "";
export function device(): string {
  let d = store.get("qdp:device") || mem;
  if (!d) { d = crypto.randomUUID(); mem = d; store.set("qdp:device", d); }
  return d;
}
export const tokenKey = (slug: string) => `qdp:tok:${slug}`;
export const betKey = (slug: string) => `qdp:bet:${slug}`;

/** Counts one visit per browser, per page type, per day. Random ID only; fire-and-forget. */
export function track(path: string) {
  const page = path === "/" ? "home" : path === "/start" ? "start" : path === "/open" ? "open"
    : /^\/p\/[a-z0-9]+$/i.test(path) || (/^\/[a-z0-9_]+$/i.test(path) && !/^\/(terms|privacy|wall|store|week|code|ideas|changelog|agent|admin|make)$/i.test(path)) ? "pool" : "other";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  const k = `qdp:hit:${page}:${today}`;
  if (store.get(k)) return;
  store.set(k, "1");
  rpc("hit", { p_device: device().replace(/-/g, "").toLowerCase(), p_page: page }).catch(() => {});
}
