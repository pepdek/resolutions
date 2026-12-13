import { DAY } from "../shared/rules";

type Page = { id: number; source: string | null; createdAt: Date };
type Event = { kind: string; pactId: number; browserKey: string; day: number };

/** The four launch numbers, overall and for each test group. A null means there is nothing to divide by yet. */
export function launchNumbers(pages: Page[], notes: { pactId: number }[], events: Event[], now: number) {
  const makers = new Set(events.filter(e => e.kind === "made").map(e => e.browserKey));
  const ratio = (a: number, b: number) => (b ? Math.round((a / b) * 100) / 100 : null);
  const row = (group: string, set: Page[]) => {
    const ids = new Set(set.map(p => p.id));
    const here = events.filter(e => ids.has(e.pactId));
    const visitors = new Set(here.filter(e => e.kind === "visit").map(e => e.browserKey));
    // Week two is days 7 to 13, so only pages at least 14 days old can be judged.
    const old = set.filter(p => now - p.createdAt.getTime() >= 14 * DAY);
    const back = old.filter(p => {
      const first = Math.floor(p.createdAt.getTime() / DAY);
      return here.some(e => e.pactId === p.id && e.kind === "open" && e.day - first >= 7 && e.day - first < 14);
    });
    return {
      group,
      pages: set.length,
      sharesPerMaker: ratio(here.filter(e => e.kind === "share").length, set.length),
      notesPerPage: ratio(notes.filter(n => ids.has(n.pactId)).length, set.length),
      visitorsWhoMake: ratio([...visitors].filter(v => makers.has(v)).length, visitors.size),
      weekTwoReturn: ratio(back.length, old.length),
    };
  };
  const groups = [...new Set(pages.map(p => p.source ?? "no tag"))].sort();
  return [row("everyone", pages), ...groups.map(g => row(g, pages.filter(p => (p.source ?? "no tag") === g)))];
}
