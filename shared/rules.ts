export const DAY = 86_400_000;
export const DEFAULT_SEASON_START = "2027-01-01T00:00:00-08:00";
export const SEASON_END = "2027-02-16T00:00:00-08:00";
export const WITNESS_SEATS = 2;

export const PRODUCTS = {
  clap: { label: "Slow clap", cents: 100, blurb: "Sarcastic or sincere. They will not know." },
  horn: { label: "Air horn", cents: 100, blurb: "Loud, on their page, in large letters." },
  roast: { label: "Roast", cents: 200, blurb: "Your own words, pinned to their page." },
  veto: { label: "Excuse veto", cents: 300, blurb: "Overrules the witnesses. The excuse stands." },
  pass: { label: "Season pass", cents: 1200, blurb: "Every hit and veto free for this group until Feb 15. Free hits do not move your wall rank." },
} as const;
export type Sku = keyof typeof PRODUCTS;
export const price$ = (sku: Sku) => `$${PRODUCTS[sku].cents / 100}`;

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

const VAGUE_GOALS = ["get fit", "be better", "get healthy", "be healthier", "lose weight", "be happier", "be more productive", "save money", "read more", "work out more", "exercise more", "eat better", "be present", "get in shape"];
const NOT_A_PRICE = ["nothing", "time", "effort", "willpower", "energy", "laziness", "being lazy", "bad habits", "excuses", "comfort", "my comfort zone", "procrastination", "some time", "a lot", "everything", "idk", "not sure"];

/** Returns a reason the goal is rejected, or null. */
export function goalProblem(goal: string): string | null {
  const g = clean(goal);
  if (VAGUE_GOALS.includes(g)) return "That is a wish. Say what you will actually do, like “Lift on Monday and Thursday”.";
  if (g.split(" ").length < 3) return "Too short to check. Say what you will do, in at least three words.";
  return null;
}

/** Returns a reason the price is rejected, or null. */
export function priceProblem(price: string, goal: string): string | null {
  const p = clean(price);
  if (NOT_A_PRICE.includes(p.replace(/^(my |the |some |all )/, ""))) return "That costs you nothing. Name something you would miss, like “Saturday sleep-ins”.";
  if (p.split(" ").length < 2) return "Be specific. “Saturday sleep-ins” works, “sleep” does not.";
  if (p === clean(goal)) return "That is the resolution again. What do you give up to do it?";
  return null;
}

export type Timing = { start: number; quitDay: number; end: number };
export function timing(seasonStart = DEFAULT_SEASON_START): Timing {
  const start = Date.parse(seasonStart);
  return { start, quitDay: start + 7 * DAY, end: Math.max(Date.parse(SEASON_END), start + 46 * DAY) };
}
/** A week can be answered from its fifth day, so nobody is asked about days that have not happened. */
export const CHECKIN_DELAY = 4 * DAY;
/** Index of the week open for answers, or null when check-ins are closed. */
export function weekAt(now: number, t: Timing): number | null {
  if (now < t.start + CHECKIN_DELAY || now >= t.end) return null;
  return Math.floor((now - t.start - CHECKIN_DELAY) / (7 * DAY));
}

export type Verdict = "open" | "accepted" | "rejected";
/** A tie goes to the excuse. With one witness seated, that vote decides. */
export function verdict(votes: boolean[], seated: number, vetoed: boolean): Verdict {
  if (vetoed) return "accepted";
  if (seated === 0 || votes.length < seated) return "open";
  return votes.filter(Boolean).length * 2 >= votes.length ? "accepted" : "rejected";
}
