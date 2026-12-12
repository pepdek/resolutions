import { env } from "cloudflare:workers";
import { createHash, randomBytes } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq, gte, inArray, ne, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { flags, hits, pacts, votes, wallets, weeks, witnesses } from "../drizzle/schema";
import { goalProblem, priceProblem, timing, verdict, weekAt, WITNESS_SEATS, ITEMS } from "../shared/rules";
import { db, deliver } from "./db";
import { checkout, paymentsMode } from "./payments";
import { publicProcedure, router } from "./trpc";

const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const newToken = () => randomBytes(24).toString("hex");
const bad = (message: string) => new TRPCError({ code: "BAD_REQUEST", message });
const season = () => timing(env.SEASON_START);
/** Three reports from different browsers takes a page off the wall. */
const FLAG_LIMIT = 3;

const slug = z.string().min(6).max(20);
const token = z.string().min(20).max(100);
const key = z.string().min(10).max(64);
const line = (max: number) => z.string().trim().min(1).max(max);

async function getPact(s: string) {
  const [p] = await db().select().from(pacts).where(eq(pacts.slug, s)).limit(1);
  if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "No resolution lives at this address." });
  return p;
}
async function asOwner(s: string, t: string) {
  const p = await getPact(s);
  if (p.ownerHash !== hash(t)) throw new TRPCError({ code: "UNAUTHORIZED", message: "Only the owner can do that." });
  return p;
}
async function findWitness(pactId: number, t?: string) {
  if (!t) return undefined;
  const [w] = await db().select().from(witnesses).where(and(eq(witnesses.pactId, pactId), eq(witnesses.tokenHash, hash(t)))).limit(1);
  return w;
}
const alive = (p: { ending: string | null }) => { if (p.ending === "buried") throw bad("This one is buried."); };
const real = (p: { isExample: boolean }) => { if (p.isExample) throw bad("This is an example, not a person."); };
function checkWords(goal: string, price: string) {
  const problem = goalProblem(goal) ?? priceProblem(price, goal);
  if (problem) throw bad(problem);
}
const flagged = sql`(select count(*) from flags where flags.pactId = ${pacts.id}) >= ${FLAG_LIMIT}`;

export const appRouter = router({
  meta: publicProcedure.query(() => ({ ...season(), payments: paymentsMode(), now: Date.now() })),

  wall: publicProcedure.query(async () =>
    db().select({ slug: pacts.slug, name: pacts.name, goal: pacts.goal, price: pacts.price, hitCount: pacts.hitCount, ending: pacts.ending, isExample: pacts.isExample })
      .from(pacts).where(and(eq(pacts.isPublic, true), sql`not ${flagged}`))
      .orderBy(asc(pacts.isExample), desc(pacts.hitCount), desc(pacts.id)).limit(100)),

  create: publicProcedure
    .input(z.object({ name: line(40), goal: line(100), price: line(100), isPublic: z.boolean() }))
    .mutation(async ({ input }) => {
      checkWords(input.goal, input.price);
      const ownerToken = newToken();
      const [p] = await db().insert(pacts)
        .values({ ...input, slug: nanoid(10), ownerHash: hash(ownerToken), inviteCode: nanoid(12) }).returning();
      return { slug: p.slug, ownerToken };
    }),

  get: publicProcedure
    .input(z.object({ slug, ownerToken: token.optional(), witnessToken: token.optional(), nodKey: key.optional() }))
    .query(async ({ input }) => {
      const p = await getPact(input.slug);
      const d = db();
      const [ws, wk, hs, fl] = await Promise.all([
        d.select().from(witnesses).where(eq(witnesses.pactId, p.id)).orderBy(asc(witnesses.seat)),
        d.select().from(weeks).where(eq(weeks.pactId, p.id)).orderBy(desc(weeks.week)),
        d.select().from(hits).where(and(eq(hits.pactId, p.id), ne(hits.kind, "nod"))).orderBy(desc(hits.id)).limit(20),
        d.select({ n: sql<number>`count(*)` }).from(flags).where(eq(flags.pactId, p.id)),
      ]);
      const vs = wk.length ? await d.select().from(votes).where(inArray(votes.weekId, wk.map(w => w.id))) : [];
      const isOwner = !!input.ownerToken && p.ownerHash === hash(input.ownerToken);
      const me = input.witnessToken ? ws.find(w => w.tokenHash === hash(input.witnessToken!)) : undefined;
      const nodded = input.nodKey
        ? (await d.select({ id: hits.id }).from(hits).where(and(eq(hits.pactId, p.id), eq(hits.nodKey, input.nodKey))).limit(1)).length > 0
        : false;
      const now = Date.now();
      const current = weekAt(now, season());
      return {
        slug: p.slug, isExample: p.isExample, name: p.name, goal: p.goal, price: p.price, firstGoal: p.firstGoal,
        isPublic: p.isPublic, ending: p.ending, epitaph: p.epitaph, hitCount: p.hitCount, hasPass: p.hasPass,
        hidden: (fl[0]?.n ?? 0) >= FLAG_LIMIT,
        role: isOwner ? "owner" as const : me ? "witness" as const : "visitor" as const,
        inviteCode: isOwner ? p.inviteCode : null,
        myWitnessId: me?.id ?? null,
        witnesses: ws.map(w => ({ id: w.id, name: w.name, bs: w.bs })),
        currentWeek: current,
        answeredThisWeek: wk.some(w => w.week === current),
        nodded,
        weeks: wk.map(w => {
          const cast = vs.filter(v => v.weekId === w.id && ws.some(x => x.id === v.witnessId));
          return {
            id: w.id, week: w.week, answer: w.answer, excuse: w.excuse,
            verdict: w.answer === "excuse" ? verdict(cast.map(v => v.accept), ws.length, w.vetoed) : null,
            vetoed: w.vetoed,
            myVote: me ? cast.find(v => v.witnessId === me.id)?.accept ?? null : null,
          };
        }),
        hits: hs.map(h => ({ id: h.id, kind: h.kind, fromName: h.fromName, note: h.note })),
      };
    }),

  join: publicProcedure
    .input(z.object({ slug, code: z.string().max(20), name: line(40) }))
    .mutation(async ({ input }) => {
      const p = await getPact(input.slug);
      real(p);
      alive(p);
      if (input.code !== p.inviteCode) throw bad("That invite link is no longer good. Ask for a new one.");
      const taken = await db().select({ seat: witnesses.seat }).from(witnesses).where(eq(witnesses.pactId, p.id));
      const seat = Array.from({ length: WITNESS_SEATS }, (_, i) => i).find(i => !taken.some(t => t.seat === i));
      if (seat === undefined) throw bad("They already have two friends on board.");
      const witnessToken = newToken();
      await db().insert(witnesses).values({ pactId: p.id, seat, name: input.name, tokenHash: hash(witnessToken) });
      return { witnessToken };
    }),

  removeWitness: publicProcedure
    .input(z.object({ slug, ownerToken: token, witnessId: z.number().int() }))
    .mutation(async ({ input }) => {
      const p = await asOwner(input.slug, input.ownerToken);
      await db().delete(witnesses).where(and(eq(witnesses.id, input.witnessId), eq(witnesses.pactId, p.id)));
      // A new code stops the removed person walking back in with the old link.
      await db().update(pacts).set({ inviteCode: nanoid(12) }).where(eq(pacts.id, p.id));
    }),

  callBs: publicProcedure
    .input(z.object({ slug, witnessToken: token, reason: line(140) }))
    .mutation(async ({ input }) => {
      const p = await getPact(input.slug);
      alive(p);
      const w = await findWitness(p.id, input.witnessToken);
      if (!w) throw bad("Only their friends can send a nudge.");
      await db().update(witnesses).set({ bs: input.reason }).where(eq(witnesses.id, w.id));
    }),

  rewritePrice: publicProcedure
    .input(z.object({ slug, ownerToken: token, price: line(100) }))
    .mutation(async ({ input }) => {
      const p = await asOwner(input.slug, input.ownerToken);
      alive(p);
      checkWords(p.goal, input.price);
      await db().update(pacts).set({ price: input.price }).where(eq(pacts.id, p.id));
      await db().update(witnesses).set({ bs: null }).where(eq(witnesses.pactId, p.id));
    }),

  checkIn: publicProcedure
    .input(z.object({ slug, ownerToken: token, answer: z.enum(["yes", "no", "excuse"]), excuse: z.string().trim().max(200).optional() }))
    .mutation(async ({ input }) => {
      const p = await asOwner(input.slug, input.ownerToken);
      alive(p);
      const week = weekAt(Date.now(), season());
      if (week === null) throw bad("Check-ins are closed right now.");
      if (input.answer === "excuse" && !input.excuse) throw bad("Tell them what happened so they can vote.");
      const saved = await db().insert(weeks)
        .values({ pactId: p.id, week, answer: input.answer, excuse: input.answer === "excuse" ? input.excuse! : null })
        .onConflictDoNothing().returning();
      if (!saved.length) throw bad("You already answered for this week.");
    }),

  vote: publicProcedure
    .input(z.object({ slug, witnessToken: token, weekId: z.number().int(), accept: z.boolean() }))
    .mutation(async ({ input }) => {
      const p = await getPact(input.slug);
      const w = await findWitness(p.id, input.witnessToken);
      if (!w) throw bad("Only their friends can vote.");
      const [wk] = await db().select().from(weeks).where(and(eq(weeks.id, input.weekId), eq(weeks.pactId, p.id), eq(weeks.answer, "excuse")));
      if (!wk) throw bad("There is no excuse to vote on.");
      await db().insert(votes).values({ weekId: wk.id, witnessId: w.id, accept: input.accept }).onConflictDoNothing();
    }),

  end: publicProcedure
    .input(z.object({
      slug, ownerToken: token, choice: z.enum(["recommitted", "shrunk", "buried"]),
      goal: z.string().trim().max(100).optional(), price: z.string().trim().max(100).optional(),
      epitaph: z.string().trim().max(120).optional(),
    }))
    .mutation(async ({ input }) => {
      const p = await asOwner(input.slug, input.ownerToken);
      alive(p);
      if (input.choice !== "buried" && Date.now() < season().quitDay) throw bad("That choice opens on Quitter’s Day.");
      const patch: Partial<typeof pacts.$inferInsert> = { ending: input.choice, endedAt: new Date() };
      if (input.choice === "shrunk") {
        const goal = input.goal ?? "", price = input.price ?? "";
        checkWords(goal, price);
        Object.assign(patch, { goal, price, firstGoal: p.firstGoal ?? p.goal });
      }
      if (input.choice === "buried") patch.epitaph = input.epitaph || null;
      await db().update(pacts).set(patch).where(eq(pacts.id, p.id));
    }),

  setPublic: publicProcedure
    .input(z.object({ slug, ownerToken: token, isPublic: z.boolean() }))
    .mutation(async ({ input }) => {
      const p = await asOwner(input.slug, input.ownerToken);
      await db().update(pacts).set({ isPublic: input.isPublic }).where(eq(pacts.id, p.id));
    }),

  nod: publicProcedure.input(z.object({ slug, nodKey: key })).mutation(async ({ input }) => {
    const p = await getPact(input.slug);
    real(p);
    const saved = await db().insert(hits).values({ pactId: p.id, kind: "nod", nodKey: input.nodKey }).onConflictDoNothing().returning();
    if (saved.length) await db().update(pacts).set({ hitCount: sql`${pacts.hitCount} + 1` }).where(eq(pacts.id, p.id));
  }),

  wallet: publicProcedure.input(z.object({ walletKey: key })).query(async ({ input }) => {
    const [w] = await db().select().from(wallets).where(eq(wallets.keyHash, hash(input.walletKey))).limit(1);
    return { balance: w?.balance ?? 0 };
  }),

  buyCheers: publicProcedure
    .input(z.object({ walletKey: key, pack: z.enum(["handful", "bunch", "crate"]) }))
    .mutation(async ({ input, ctx }) => {
      if (paymentsMode() === "off") throw bad("The store is not open yet.");
      return { url: await checkout({ kind: "coins", keyHash: hash(input.walletKey), pack: input.pack }, ctx.origin, "/store") };
    }),

  buyPass: publicProcedure
    .input(z.object({ slug, ownerToken: token.optional(), witnessToken: token.optional() }))
    .mutation(async ({ input, ctx }) => {
      const p = await getPact(input.slug);
      real(p);
      const inGroup = (!!input.ownerToken && p.ownerHash === hash(input.ownerToken)) || !!(await findWitness(p.id, input.witnessToken));
      if (!inGroup) throw bad("The season pass is for the owner and their friends.");
      if (p.hasPass) throw bad("Your group already has one.");
      if (paymentsMode() === "off") throw bad("The store is not open yet.");
      return { url: await checkout({ kind: "pass", pactId: p.id }, ctx.origin, `/r/${p.slug}`) };
    }),

  send: publicProcedure
    .input(z.object({
      slug, item: z.enum(["clap", "horn", "roast", "veto"]), walletKey: key,
      fromName: z.string().trim().max(40).optional(), note: z.string().trim().max(140).optional(),
      weekId: z.number().int().optional(), ownerToken: token.optional(), witnessToken: token.optional(),
    }))
    .mutation(async ({ input }) => {
      const p = await getPact(input.slug);
      real(p);
      const { item } = input;
      const inGroup = (!!input.ownerToken && p.ownerHash === hash(input.ownerToken)) || !!(await findWitness(p.id, input.witnessToken));
      if (item === "roast" && !input.note) throw bad("Write the roast first.");
      // Roasts carry free text, so only people in the group can send them.
      if ((item === "roast" || item === "veto") && !inGroup) throw bad("That one is for the owner and their friends.");
      if (item === "veto") {
        const [wk] = await db().select().from(weeks).where(and(eq(weeks.id, input.weekId ?? 0), eq(weeks.pactId, p.id), eq(weeks.answer, "excuse")));
        if (!wk) throw bad("There is no excuse to cover.");
        if (wk.vetoed) throw bad("That one is already covered.");
      }
      const covered = p.hasPass && inGroup;
      if (!covered) {
        // One statement, so two quick taps cannot spend the same Cheers.
        const cost = ITEMS[item].cheers;
        const spent = await db().update(wallets).set({ balance: sql`${wallets.balance} - ${cost}` })
          .where(and(eq(wallets.keyHash, hash(input.walletKey)), gte(wallets.balance, cost))).returning();
        if (!spent.length) throw bad("Not enough Cheers. Pick up more in the store.");
      }
      await deliver({ pactId: p.id, item, fromName: input.fromName || "Someone", note: input.note, weekId: input.weekId }, !covered);
    }),

  removeHit: publicProcedure
    .input(z.object({ slug, ownerToken: token, hitId: z.number().int() }))
    .mutation(async ({ input }) => {
      const p = await asOwner(input.slug, input.ownerToken);
      await db().delete(hits).where(and(eq(hits.id, input.hitId), eq(hits.pactId, p.id), ne(hits.kind, "nod")));
    }),

  report: publicProcedure.input(z.object({ slug, reporterKey: key })).mutation(async ({ input }) => {
    const p = await getPact(input.slug);
    await db().insert(flags).values({ pactId: p.id, reporterKey: input.reporterKey }).onConflictDoNothing();
  }),
});

export type AppRouter = typeof appRouter;
