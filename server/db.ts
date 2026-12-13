import { env } from "cloudflare:workers";
import { and, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { hits, orders, pacts, wallets, weeks } from "../drizzle/schema";
import { DAY, FOUNDER, PACKS, type Item, type Pack } from "../shared/rules";

export const db = () => drizzle(env.DB);

export type Grant = { pactId: number; item: Item; fromName?: string; note?: string; weekId?: number };
/** What a Stripe payment buys. */
export type Purchase = { kind: "pass"; pactId: number } | { kind: "founder"; pactId: number } | { kind: "coins"; keyHash: string; pack: Pack };

/** Puts a sent item on the page. Cheers or a season pass must already have covered it. */
export async function deliver({ pactId, item, fromName, note, weekId }: Grant, ranked = true) {
  const d = db();
  if (item === "veto") {
    if (weekId) await d.update(weeks).set({ vetoed: true }).where(eq(weeks.id, weekId));
  } else {
    await d.batch([
      d.insert(hits).values({ pactId, kind: item, fromName: fromName ?? null, note: item === "roast" ? note ?? null : null }),
      d.update(pacts).set({ hitCount: sql`${pacts.hitCount} + ${ranked ? 1 : 0}` }).where(eq(pacts.id, pactId)),
    ]);
  }
}

/** Fulfils a Stripe session once, however many times Stripe delivers it. */
export async function fulfil(sessionId: string, p: Purchase) {
  const d = db();
  const order = d.insert(orders)
    .values({ sessionId, pactId: p.kind === "coins" ? 0 : p.pactId, sku: p.kind === "coins" ? p.pack : p.kind, payload: JSON.stringify(p) })
    .onConflictDoNothing().returning();
  if (!(await order).length) return;
  await apply(p);
}

export async function apply(p: Purchase) {
  const d = db();
  if (p.kind === "pass") {
    await d.update(pacts).set({ hasPass: true }).where(eq(pacts.id, p.pactId));
  } else if (p.kind === "founder") {
    // A second payment must not restart the week.
    await d.update(pacts).set({ founder: true, pinnedUntil: new Date(Date.now() + FOUNDER.pinDays * DAY) })
      .where(and(eq(pacts.id, p.pactId), eq(pacts.founder, false)));
  } else {
    const n = PACKS[p.pack].cheers;
    await d.insert(wallets).values({ keyHash: p.keyHash, balance: n })
      .onConflictDoUpdate({ target: wallets.keyHash, set: { balance: sql`${wallets.balance} + ${n}` } });
  }
}
