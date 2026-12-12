import { env } from "cloudflare:workers";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { hits, orders, pacts, weeks } from "../drizzle/schema";
import type { Sku } from "../shared/rules";

export const db = () => drizzle(env.DB);

export type Grant = { pactId: number; sku: Sku; fromName?: string; note?: string; weekId?: number };

/** Applies a paid (or pass-covered) item. */
export async function grant({ pactId, sku, fromName, note, weekId }: Grant, ranked = true) {
  const d = db();
  if (sku === "pass") {
    await d.update(pacts).set({ hasPass: true }).where(eq(pacts.id, pactId));
  } else if (sku === "veto") {
    if (weekId) await d.update(weeks).set({ vetoed: true }).where(eq(weeks.id, weekId));
  } else {
    await d.batch([
      d.insert(hits).values({ pactId, kind: sku, fromName: fromName ?? null, note: sku === "roast" ? note ?? null : null }),
      d.update(pacts).set({ hitCount: sql`${pacts.hitCount} + ${ranked ? 1 : 0}` }).where(eq(pacts.id, pactId)),
    ]);
  }
}

/** Fulfils a Stripe session once, however many times Stripe delivers it. */
export async function fulfil(sessionId: string, g: Grant) {
  const inserted = await db().insert(orders)
    .values({ sessionId, pactId: g.pactId, sku: g.sku, payload: JSON.stringify(g) })
    .onConflictDoNothing().returning();
  if (inserted.length) await grant(g);
}
