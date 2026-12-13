export const DAY = 86_400_000;
export const DEFAULT_SEASON_START = "2027-01-01T00:00:00-08:00";
export const SEASON_END = "2027-02-16T00:00:00-08:00";
export const WITNESS_SEATS = 2;

/** What friends send each other, priced in Cheers. */
export const ITEMS = {
  clap: { label: "Slow clap", cheers: 1, blurb: "Sincere or not. They will never know." },
  horn: { label: "Air horn", cheers: 1, blurb: "Big letters on their page." },
  roast: { label: "Friendly roast", cheers: 2, blurb: "Your own words, pinned to their page." },
  veto: { label: "Free pass", cheers: 3, blurb: "Lets an excuse stand, whatever the vote said." },
} as const;
export type Item = keyof typeof ITEMS;

export const PACKS = {
  handful: { label: "Handful", cheers: 5, cents: 499 },
  bunch: { label: "Bunch", cheers: 12, cents: 999 },
  crate: { label: "Crate", cheers: 30, cents: 1999 },
} as const;
export type Pack = keyof typeof PACKS;

export const SEASON_PASS = { label: "Season pass", cents: 1200, blurb: "Everything free for your group until Feb 15. Free sends do not move your wall rank." };
export const FOUNDER = { label: "Founding member", cents: 900, pinDays: 7 } as const;
export const dollars = (cents: number) => `$${cents % 100 ? (cents / 100).toFixed(2) : cents / 100}`;
export const cheersLabel = (n: number) => `${n} ${n === 1 ? "Cheer" : "Cheers"}`;

/** Links and handles are what spammers are after, so no field takes them. */
export const hasLink = (s: string) => /https?:|www\.|@\w|\b[a-z0-9-]+\.(com|net|org|io|co|xyz|ru|cn|app|ly|me|info|biz|shop|link|site|online|top|gg|ai)\b/i.test(s);
export const NO_LINKS = "No links or handles, please.";
/** Drops a closing full stop, so sentences built around the words do not end in two. */
export const bare = (s: string) => s.replace(/[\s.!]+$/, "");

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

const VAGUE_GOALS = ["get fit", "be better", "get healthy", "be healthier", "lose weight", "be happier", "be more productive", "save money", "read more", "work out more", "exercise more", "eat better", "be present", "get in shape"];
const NOT_A_PRICE = ["nothing", "time", "effort", "willpower", "energy", "laziness", "being lazy", "bad habits", "excuses", "comfort", "my comfort zone", "procrastination", "some time", "a lot", "everything", "idk", "not sure"];

/** Returns a reason the goal is rejected, or null. */
export function goalProblem(goal: string): string | null {
  if (hasLink(goal)) return NO_LINKS;
  const g = clean(goal);
  if (VAGUE_GOALS.includes(g)) return "Love it. Now make it something you can check off, like “lift on Monday and Thursday”.";
  if (g.split(" ").length < 3) return "Tell us a little more, in at least three words.";
  return null;
}

/** Returns a reason the price is rejected, or null. */
export function priceProblem(price: string, goal: string): string | null {
  if (hasLink(price)) return NO_LINKS;
  const p = clean(price);
  if (NOT_A_PRICE.includes(p.replace(/^(my |the |some |all )/, ""))) return "Pick something you will actually miss, like “Saturday sleep-ins”.";
  if (p.split(" ").length < 2) return "A bit more detail helps. “Saturday sleep-ins” beats “sleep”.";
  if (p === clean(goal)) return "That is your resolution again. What will you trade for it?";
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

/** One sealed note for each check-in week. */
export const noteSlots = (t: Timing) => Math.ceil((t.end - t.start - CHECKIN_DELAY) / (7 * DAY));
export const noteOpens = (slot: number, t: Timing) => t.start + CHECKIN_DELAY + slot * 7 * DAY;
export const NOTE_MAX = 200;
export const WRAP_CHEERS = 2;
export const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
