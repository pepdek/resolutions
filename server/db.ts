import { and, count, desc, eq, isNull, like } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import {
  abuseReports,
  InsertUser,
  productEvents,
  resolutionCheckIns,
  resolutionMessages,
  resolutionReferrals,
  resolutions,
  users,
} from "../drizzle/schema";
import { ENV } from './_core/env';

// The managed database closes a connection after about 340 seconds without
// traffic. Keep idle connections below the pool size and retry read requests
// once when MySQL has closed the connection underneath us.
const IDLE_TIMEOUT_MS = 240_000;
const CONNECTION_LOST_CODES = new Set(["PROTOCOL_CONNECTION_LOST", "ECONNRESET", "EPIPE"]);

function isConnectionLost(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && CONNECTION_LOST_CODES.has(code);
}

function isReadStatement(query: unknown): boolean {
  const sql = typeof query === "string" ? query : (query as { sql?: unknown } | null)?.sql;
  return typeof sql === "string" && /^\s*(select|show)\b/i.test(sql);
}

function createDb(uri: string) {
  const pool = mysql.createPool({
    uri,
    connectionLimit: 10,
    maxIdle: 5,
    idleTimeout: IDLE_TIMEOUT_MS,
  });

  for (const method of ["query", "execute"] as const) {
    const run = pool[method].bind(pool) as (...args: unknown[]) => Promise<unknown>;
    const runWithRetry = async (...args: unknown[]) => {
      try {
        return await run(...args);
      } catch (error) {
        if (!isReadStatement(args[0]) || !isConnectionLost(error)) throw error;
        return run(...args);
      }
    };
    Object.assign(pool, { [method]: runWithRetry });
  }

  return drizzle(pool);
}

let _db: ReturnType<typeof createDb> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = createDb(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) throw new Error("Database is not available");

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;

  for (const field of textFields) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = 'admin';
    updateSet.role = 'admin';
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getStarterMomentum() {
  const db = await getDb();
  if (!db) return { starterResolutions: 0, adaptedResolutions: 0, seedEvents: 0 };
  const [resolutionCount] = await db.select({ value: count() }).from(resolutions).where(like(resolutions.slug, "seed50-%"));
  const [adaptedCount] = await db
    .select({ value: count() })
    .from(resolutionReferrals)
    .innerJoin(resolutions, eq(resolutions.id, resolutionReferrals.targetResolutionId))
    .where(like(resolutions.slug, "seed50-%"));
  const [eventCount] = await db.select({ value: count() }).from(productEvents).where(like(productEvents.eventType, "starter_resolution_%"));
  return {
    starterResolutions: Number(resolutionCount?.value ?? 0),
    adaptedResolutions: Number(adaptedCount?.value ?? 0),
    seedEvents: Number(eventCount?.value ?? 0),
  };
}

export async function getLoopAnalytics() {
  const db = await getDb();
  if (!db) return { creators: 0, friendMessages: 0, checkIns: 0, secondGenerationResolutions: 0 };
  const rows = await db
    .select({ eventType: productEvents.eventType, total: count() })
    .from(productEvents)
    .groupBy(productEvents.eventType);
  const totals = new Map(rows.map(row => [row.eventType, Number(row.total)]));
  return {
    creators: totals.get("resolution_created") ?? 0,
    friendMessages: totals.get("friend_message_submitted") ?? 0,
    checkIns: totals.get("weekly_checkin_submitted") ?? 0,
    secondGenerationResolutions: totals.get("resolution_copied") ?? 0,
  };
}

type CreateResolutionData = {
  slug: string;
  creatorName: string;
  title: string;
  description?: string;
  minimumBehavior: string;
  frequency: string;
  startDate: Date;
  endDate: Date;
  cadence: "weekly" | "monthly";
  creatorTokenHash: string;
};

export async function createResolution(data: CreateResolutionData) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.insert(resolutions).values({
    ...data,
    description: data.description || null,
  });
  const id = Number(result[0].insertId);
  const created = await db.select().from(resolutions).where(eq(resolutions.id, id)).limit(1);
  if (!created[0]) throw new Error("Resolution could not be created");
  return created[0];
}

export async function getResolutionBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(resolutions).where(eq(resolutions.slug, slug)).limit(1);
  return result[0];
}

export async function getResolutionForOwner(slug: string, creatorTokenHash: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(resolutions)
    .where(and(eq(resolutions.slug, slug), eq(resolutions.creatorTokenHash, creatorTokenHash)))
    .limit(1);
  return result[0];
}

export async function getMessagesForResolution(resolutionId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(resolutionMessages)
    .where(and(eq(resolutionMessages.resolutionId, resolutionId), isNull(resolutionMessages.deletedAt)))
    .orderBy(desc(resolutionMessages.createdAt));
}

export async function getCheckInsForResolution(resolutionId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(resolutionCheckIns)
    .where(eq(resolutionCheckIns.resolutionId, resolutionId))
    .orderBy(desc(resolutionCheckIns.createdAt));
}

export async function addResolutionMessage(data: {
  resolutionId: number;
  senderName: string;
  promptType: "encouragement" | "difficult_day" | "prediction" | "challenge";
  body: string;
  isAnonymous: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.insert(resolutionMessages).values(data);
  const created = await db.select().from(resolutionMessages).where(eq(resolutionMessages.id, Number(result[0].insertId))).limit(1);
  if (!created[0]) throw new Error("Message could not be created");
  return created[0];
}

export async function deleteResolutionMessage(messageId: number, resolutionId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db
    .update(resolutionMessages)
    .set({ deletedAt: new Date() })
    .where(and(eq(resolutionMessages.id, messageId), eq(resolutionMessages.resolutionId, resolutionId)));
}

export async function addCheckIn(data: {
  resolutionId: number;
  periodStart: Date;
  periodEnd: Date;
  status: "on_track" | "behind" | "restarting" | "completed";
  note?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.insert(resolutionCheckIns).values({ ...data, note: data.note || null });
  const created = await db.select().from(resolutionCheckIns).where(eq(resolutionCheckIns.id, Number(result[0].insertId))).limit(1);
  if (!created[0]) throw new Error("Check-in could not be created");
  return created[0];
}

export async function updateResolutionStatus(resolutionId: number, status: "active" | "behind" | "restarting" | "completed") {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.update(resolutions).set({ status }).where(eq(resolutions.id, resolutionId));
}

export async function recordProductEvent(data: {
  eventType: string;
  resolutionId?: number;
  sourceResolutionId?: number;
  sourceMessageId?: number;
  shareChannel?: string;
  metadata?: string;
}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(productEvents).values({
    ...data,
    resolutionId: data.resolutionId ?? null,
    sourceResolutionId: data.sourceResolutionId ?? null,
    sourceMessageId: data.sourceMessageId ?? null,
    shareChannel: data.shareChannel ?? null,
    metadata: data.metadata ?? null,
  });
}

export async function recordReferral(data: {
  sourceResolutionId: number;
  sourceMessageId?: number;
  targetResolutionId: number;
  kind: "copy" | "adapt";
}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(resolutionReferrals).values({
    ...data,
    sourceMessageId: data.sourceMessageId ?? null,
  });
}

export async function createAbuseReport(data: {
  resolutionId: number;
  messageId?: number;
  reason: "harassment" | "spam" | "privacy" | "other";
  note?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.insert(abuseReports).values({
    ...data,
    messageId: data.messageId ?? null,
    note: data.note || null,
  });
}
