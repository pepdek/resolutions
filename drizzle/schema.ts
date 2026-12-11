import { date, index, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const resolutions = mysqlTable(
  "resolutions",
  {
    id: int("id").autoincrement().primaryKey(),
    slug: varchar("slug", { length: 32 }).notNull().unique(),
    creatorName: varchar("creatorName", { length: 120 }).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    description: text("description"),
    minimumBehavior: varchar("minimumBehavior", { length: 240 }).notNull(),
    frequency: varchar("frequency", { length: 100 }).notNull(),
    startDate: date("startDate").notNull(),
    endDate: date("endDate").notNull(),
    cadence: mysqlEnum("cadence", ["weekly", "monthly"]).default("weekly").notNull(),
    status: mysqlEnum("status", ["active", "behind", "restarting", "completed"]).default("active").notNull(),
    creatorTokenHash: varchar("creatorTokenHash", { length: 64 }).notNull().unique(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    slugIdx: index("resolutions_slug_idx").on(table.slug),
  })
);

export const resolutionMessages = mysqlTable(
  "resolutionMessages",
  {
    id: int("id").autoincrement().primaryKey(),
    resolutionId: int("resolutionId").notNull(),
    senderName: varchar("senderName", { length: 120 }).notNull(),
    promptType: mysqlEnum("promptType", ["encouragement", "difficult_day", "prediction", "challenge"]).notNull(),
    body: text("body").notNull(),
    isAnonymous: int("isAnonymous").default(0).notNull(),
    deletedAt: timestamp("deletedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    resolutionIdx: index("messages_resolution_idx").on(table.resolutionId),
  })
);

export const resolutionCheckIns = mysqlTable(
  "resolutionCheckIns",
  {
    id: int("id").autoincrement().primaryKey(),
    resolutionId: int("resolutionId").notNull(),
    periodStart: date("periodStart").notNull(),
    periodEnd: date("periodEnd").notNull(),
    status: mysqlEnum("status", ["on_track", "behind", "restarting", "completed"]).notNull(),
    note: varchar("note", { length: 500 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    resolutionIdx: index("checkins_resolution_idx").on(table.resolutionId),
  })
);

export const productEvents = mysqlTable(
  "productEvents",
  {
    id: int("id").autoincrement().primaryKey(),
    eventType: varchar("eventType", { length: 80 }).notNull(),
    resolutionId: int("resolutionId"),
    sourceResolutionId: int("sourceResolutionId"),
    sourceMessageId: int("sourceMessageId"),
    shareChannel: varchar("shareChannel", { length: 40 }),
    metadata: text("metadata"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    eventTypeIdx: index("events_type_idx").on(table.eventType),
    resolutionIdx: index("events_resolution_idx").on(table.resolutionId),
  })
);

export const resolutionReferrals = mysqlTable(
  "resolutionReferrals",
  {
    id: int("id").autoincrement().primaryKey(),
    sourceResolutionId: int("sourceResolutionId").notNull(),
    sourceMessageId: int("sourceMessageId"),
    targetResolutionId: int("targetResolutionId").notNull(),
    kind: mysqlEnum("kind", ["copy", "adapt"]).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    sourceIdx: index("referrals_source_idx").on(table.sourceResolutionId),
    targetIdx: index("referrals_target_idx").on(table.targetResolutionId),
  })
);

export const abuseReports = mysqlTable(
  "abuseReports",
  {
    id: int("id").autoincrement().primaryKey(),
    resolutionId: int("resolutionId").notNull(),
    messageId: int("messageId"),
    reason: mysqlEnum("reason", ["harassment", "spam", "privacy", "other"]).notNull(),
    note: varchar("note", { length: 500 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    reportResolutionIdx: index("reports_resolution_idx").on(table.resolutionId),
  })
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Resolution = typeof resolutions.$inferSelect;
export type ResolutionMessage = typeof resolutionMessages.$inferSelect;
export type ResolutionCheckIn = typeof resolutionCheckIns.$inferSelect;
