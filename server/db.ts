import { env } from "cloudflare:workers";
import { and, count, desc, eq, isNull, like } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import {
  abuseReports,
  productEvents,
  resolutionCheckIns,
  resolutionMessages,
  resolutionReferrals,
  resolutions,
} from "../drizzle/schema";

function getDb() {
  return drizzle(env.DB);
}

export async function getStarterMomentum() {
  const db = getDb();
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
  const db = getDb();
  const [created] = await db.insert(resolutions).values({
    ...data,
    description: data.description || null,
  }).returning();
  return created;
}

export async function getResolutionBySlug(slug: string) {
  const db = getDb();
  const result = await db.select().from(resolutions).where(eq(resolutions.slug, slug)).limit(1);
  return result[0];
}

export async function getResolutionForOwner(slug: string, creatorTokenHash: string) {
  const db = getDb();
  const result = await db
    .select()
    .from(resolutions)
    .where(and(eq(resolutions.slug, slug), eq(resolutions.creatorTokenHash, creatorTokenHash)))
    .limit(1);
  return result[0];
}

export async function getMessagesForResolution(resolutionId: number) {
  const db = getDb();
  return db
    .select()
    .from(resolutionMessages)
    .where(and(eq(resolutionMessages.resolutionId, resolutionId), isNull(resolutionMessages.deletedAt)))
    .orderBy(desc(resolutionMessages.createdAt));
}

export async function getCheckInsForResolution(resolutionId: number) {
  const db = getDb();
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
  const db = getDb();
  const [created] = await db.insert(resolutionMessages).values(data).returning();
  return created;
}

export async function deleteResolutionMessage(messageId: number, resolutionId: number) {
  const db = getDb();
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
  const db = getDb();
  const [created] = await db.insert(resolutionCheckIns).values({ ...data, note: data.note || null }).returning();
  return created;
}

export async function updateResolutionStatus(resolutionId: number, status: "active" | "behind" | "restarting" | "completed") {
  const db = getDb();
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
  const db = getDb();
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
  const db = getDb();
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
  const db = getDb();
  await db.insert(abuseReports).values({
    ...data,
    messageId: data.messageId ?? null,
    note: data.note || null,
  });
}
