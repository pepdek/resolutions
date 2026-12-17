// Quit-Date Pool: thin client for the Supabase RPCs and the reveal function.
const URL_ = "https://hlzfojfxtyvohpdozrqg.supabase.co";
const KEY = "sb_publishable_rSVh8oson3bl0XG0gzoUvw_uVmWnO1A";
export const BUY_URL = "https://buy.stripe.com/4gM28r5BDeAI6e8f049Zm0m";
export const QUITTERS_DAY = "2027-01-08";
export const FINISH = "2027-02-15";

export type Pool = {
  slug: string; name: string; resolution: string; start: string; ends: string;
  status: "alive" | "dead" | "survived"; died_on: string | null; today: string;
  streak: number; last: string | null; checked_today: boolean | null; days_alive: number;
  nudges: number; bets: number; believers: number; earliest: string | null; median: string | null;
  hist: { d: string; n: number }[]; is_owner: boolean; revealed: boolean;
  guesses: { name: string; d: string | null }[] | null;
  winners: { name: string; d?: string; off?: number }[] | null; last_at: string | null;
};

export type Grave = { slug: string; name: string; resolution: string; start: string; died_on: string; days_alive: number; bets: number; closest: number | null };
export type Wall = { dead: Grave[]; stats: { alive: number; dead: number; survived: number; bets: number } };

const ERRORS: Record<string, string> = {
  pool_closed: "Betting is closed on this one.",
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
    const code = Object.keys(ERRORS).find(k => String(body?.message ?? "").includes(k));
    throw new Error(code ? ERRORS[code] : "Something broke on our end. Try again.");
  }
  return body as T;
}

const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Los_Angeles";

export const api = {
  create: (name: string, resolution: string, startNow: boolean, onWall: boolean) =>
    rpc<{ slug: string; token: string }>("create_pool", { p_name: name, p_resolution: resolution, p_tz: tz(), p_start_now: startNow, p_on_wall: onWall }),
  wall: () => rpc<Wall>("wall_feed", {}),
  get: (slug: string, token?: string | null) => rpc<Pool | null>("get_pool", { p_slug: slug, p_token: token ?? null }),
  bet: (slug: string, name: string, quitOn: string | null) =>
    rpc<Pool>("place_bet", { p_slug: slug, p_device: device(), p_name: name, p_quit_on: quitOn }),
  checkIn: (slug: string, token: string) => rpc<Pool>("check_in", { p_slug: slug, p_token: token }),
  quit: (slug: string, token: string) => rpc<Pool>("quit_pool", { p_slug: slug, p_token: token }),
  nudge: (slug: string) => rpc<Pool>("nudge", { p_slug: slug, p_device: device() }),
  async reveal(slug: string, token: string): Promise<{ revealed?: boolean; error?: string }> {
    const r = await fetch(`${URL_}/functions/v1/reveal`, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ slug, token }),
    });
    return (await r.json().catch(() => ({ error: "network" }))) as { revealed?: boolean; error?: string };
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
