import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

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
