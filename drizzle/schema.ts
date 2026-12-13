import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const now = sql`(unixepoch())`;

export const resolutions = sqliteTable(
  "resolutions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    creatorName: text("creatorName").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    minimumBehavior: text("minimumBehavior").notNull(),
    frequency: text("frequency").notNull(),
    startDate: integer("startDate", { mode: "timestamp" }).notNull(),
    endDate: integer("endDate", { mode: "timestamp" }).notNull(),
    cadence: text("cadence", { enum: ["weekly", "monthly"] }).default("weekly").notNull(),
    status: text("status", { enum: ["active", "behind", "restarting", "completed"] }).default("active").notNull(),
    creatorTokenHash: text("creatorTokenHash").notNull().unique(),
    createdAt: integer("createdAt", { mode: "timestamp" }).default(now).notNull(),
    updatedAt: integer("updatedAt", { mode: "timestamp" }).default(now).$onUpdate(() => new Date()).notNull(),
  },
  table => ({
    slugIdx: index("resolutions_slug_idx").on(table.slug),
  })
);

export const resolutionMessages = sqliteTable(
  "resolutionMessages",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    resolutionId: integer("resolutionId").notNull(),
    senderName: text("senderName").notNull(),
    promptType: text("promptType", { enum: ["encouragement", "difficult_day", "prediction", "challenge"] }).notNull(),
    body: text("body").notNull(),
    isAnonymous: integer("isAnonymous").default(0).notNull(),
    deletedAt: integer("deletedAt", { mode: "timestamp" }),
    createdAt: integer("createdAt", { mode: "timestamp" }).default(now).notNull(),
  },
  table => ({
    resolutionIdx: index("messages_resolution_idx").on(table.resolutionId),
  })
);

export const resolutionCheckIns = sqliteTable(
  "resolutionCheckIns",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    resolutionId: integer("resolutionId").notNull(),
    periodStart: integer("periodStart", { mode: "timestamp" }).notNull(),
    periodEnd: integer("periodEnd", { mode: "timestamp" }).notNull(),
    status: text("status", { enum: ["on_track", "behind", "restarting", "completed"] }).notNull(),
    note: text("note"),
    createdAt: integer("createdAt", { mode: "timestamp" }).default(now).notNull(),
  },
  table => ({
    resolutionIdx: index("checkins_resolution_idx").on(table.resolutionId),
  })
);

export const productEvents = sqliteTable(
  "productEvents",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    eventType: text("eventType").notNull(),
    resolutionId: integer("resolutionId"),
    sourceResolutionId: integer("sourceResolutionId"),
    sourceMessageId: integer("sourceMessageId"),
    shareChannel: text("shareChannel"),
    metadata: text("metadata"),
    createdAt: integer("createdAt", { mode: "timestamp" }).default(now).notNull(),
  },
  table => ({
    eventTypeIdx: index("events_type_idx").on(table.eventType),
    resolutionIdx: index("events_resolution_idx").on(table.resolutionId),
  })
);

export const resolutionReferrals = sqliteTable(
  "resolutionReferrals",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sourceResolutionId: integer("sourceResolutionId").notNull(),
    sourceMessageId: integer("sourceMessageId"),
    targetResolutionId: integer("targetResolutionId").notNull(),
    kind: text("kind", { enum: ["copy", "adapt"] }).notNull(),
    createdAt: integer("createdAt", { mode: "timestamp" }).default(now).notNull(),
  },
  table => ({
    sourceIdx: index("referrals_source_idx").on(table.sourceResolutionId),
    targetIdx: index("referrals_target_idx").on(table.targetResolutionId),
  })
);

export const abuseReports = sqliteTable(
  "abuseReports",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    resolutionId: integer("resolutionId").notNull(),
    messageId: integer("messageId"),
    reason: text("reason", { enum: ["harassment", "spam", "privacy", "other"] }).notNull(),
    note: text("note"),
    createdAt: integer("createdAt", { mode: "timestamp" }).default(now).notNull(),
  },
  table => ({
    reportResolutionIdx: index("reports_resolution_idx").on(table.resolutionId),
  })
);

export type Resolution = typeof resolutions.$inferSelect;
export type ResolutionMessage = typeof resolutionMessages.$inferSelect;
export type ResolutionCheckIn = typeof resolutionCheckIns.$inferSelect;

/* Anti-resolution tables. The tables above belong to the first version and are left in place. */
export const pacts = sqliteTable("pacts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  ownerHash: text("ownerHash").notNull().unique(),
  inviteCode: text("inviteCode").notNull(),
  name: text("name").notNull(),
  goal: text("goal").notNull(),
  price: text("price").notNull(),
  firstGoal: text("firstGoal"),
  isPublic: integer("isPublic", { mode: "boolean" }).notNull(),
  ending: text("ending", { enum: ["recommitted", "shrunk", "buried"] }),
  epitaph: text("epitaph"),
  endedAt: integer("endedAt", { mode: "timestamp" }),
  hitCount: integer("hitCount").default(0).notNull(),
  hasPass: integer("hasPass", { mode: "boolean" }).default(false).notNull(),
  isExample: integer("isExample", { mode: "boolean" }).default(false).notNull(),
  /** Taken down by the site's owner. */
  founder: integer("founder", { mode: "boolean" }).default(false).notNull(),
  /** Paid for: held at the top of the wall until this time, and labelled as paid. */
  pinnedUntil: integer("pinnedUntil", { mode: "timestamp" }),
  hidden: integer("hidden", { mode: "boolean" }).default(false).notNull(),
  /** Six characters a friend can type when an app blocks the link. */
  code: text("code"),
  /** Which test group this page came from, set by a ?g= link and passed along to pages it leads to. */
  source: text("source"),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(now).notNull(),
}, t => ({ codeIdx: uniqueIndex("pacts_code_idx").on(t.code), wallIdx: index("pacts_wall_idx").on(t.isPublic, t.hitCount) }));

export const witnesses = sqliteTable("witnesses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pactId: integer("pactId").notNull(),
  seat: integer("seat").notNull(),
  tokenHash: text("tokenHash").notNull().unique(),
  name: text("name").notNull(),
  bs: text("bs"),
}, t => ({ seatIdx: uniqueIndex("witness_seat_idx").on(t.pactId, t.seat) }));

export const weeks = sqliteTable("weeks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pactId: integer("pactId").notNull(),
  week: integer("week").notNull(),
  answer: text("answer", { enum: ["yes", "no", "excuse"] }).notNull(),
  excuse: text("excuse"),
  vetoed: integer("vetoed", { mode: "boolean" }).default(false).notNull(),
}, t => ({ weekIdx: uniqueIndex("week_once_idx").on(t.pactId, t.week) }));

export const votes = sqliteTable("votes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  weekId: integer("weekId").notNull(),
  witnessId: integer("witnessId").notNull(),
  accept: integer("accept", { mode: "boolean" }).notNull(),
}, t => ({ voteIdx: uniqueIndex("vote_once_idx").on(t.weekId, t.witnessId) }));

export const hits = sqliteTable("hits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pactId: integer("pactId").notNull(),
  kind: text("kind", { enum: ["nod", "clap", "horn", "roast"] }).notNull(),
  fromName: text("fromName"),
  note: text("note"),
  /** Set for free nods so each browser gets one per pact. */
  nodKey: text("nodKey"),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(now).notNull(),
}, t => ({
  pactIdx: index("hits_pact_idx").on(t.pactId),
  nodIdx: uniqueIndex("hits_nod_idx").on(t.pactId, t.nodKey),
}));

export const flags = sqliteTable("flags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pactId: integer("pactId").notNull(),
  reporterKey: text("reporterKey").notNull(),
}, t => ({ flagIdx: uniqueIndex("flag_once_idx").on(t.pactId, t.reporterKey) }));

/** One-tap verdicts on a trade, left before the season starts. */
export const takes = sqliteTable("takes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pactId: integer("pactId").notNull(),
  browserKey: text("browserKey").notNull(),
  take: text("take", { enum: ["fair", "easy", "doomed"] }).notNull(),
}, t => ({ takeIdx: uniqueIndex("take_once_idx").on(t.pactId, t.browserKey) }));

/** Counters that slow down spam. Keys hold a hash of the network address, never the address. */
export const limits = sqliteTable("limits", {
  key: text("key").primaryKey(),
  n: integer("n").default(1).notNull(),
});

/** Cheers balance for one browser. The key is a secret only that browser holds. */
export const wallets = sqliteTable("wallets", {
  keyHash: text("keyHash").primaryKey(),
  balance: integer("balance").default(0).notNull(),
});

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: text("sessionId").notNull().unique(),
  pactId: integer("pactId").notNull(),
  sku: text("sku").notNull(),
  payload: text("payload").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }).default(now).notNull(),
});

/** A note a friend leaves, sealed until its week. One per friend per page. */
export const notes = sqliteTable("notes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pactId: integer("pactId").notNull(),
  slot: integer("slot").notNull(),
  browserKey: text("browserKey").notNull(),
  fromName: text("fromName").notNull(),
  body: text("body").notNull(),
  wrapped: integer("wrapped", { mode: "boolean" }).default(false).notNull(),
}, t => ({ slotIdx: uniqueIndex("note_slot_idx").on(t.pactId, t.slot), writerIdx: uniqueIndex("note_writer_idx").on(t.pactId, t.browserKey) }));

/** What the four launch numbers are counted from: at most one row per browser, page, kind and day. */
export const events = sqliteTable("events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["made", "visit", "open", "share"] }).notNull(),
  pactId: integer("pactId").notNull(),
  browserKey: text("browserKey").notNull(),
  day: integer("day").notNull(),
}, t => ({ onceIdx: uniqueIndex("event_once_idx").on(t.kind, t.pactId, t.browserKey, t.day) }));
