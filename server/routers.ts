import { COOKIE_NAME } from "@shared/const";
import { createHash, randomBytes } from "node:crypto";
import { nanoid } from "nanoid";
import { z } from "zod";
import {
  addCheckIn,
  createAbuseReport,
  addResolutionMessage,
  createResolution,
  deleteResolutionMessage,
  getCheckInsForResolution,
  getMessagesForResolution,
  getResolutionBySlug,
  getResolutionForOwner,
  getLoopAnalytics,
  getStarterMomentum,
  recordProductEvent,
  recordReferral,
  updateResolutionStatus,
} from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";

const promptTypes = ["encouragement", "difficult_day", "prediction", "challenge"] as const;
const checkInStatuses = ["on_track", "behind", "restarting", "completed"] as const;

const resolutionInput = z.object({
  creatorName: z.string().trim().min(1).max(120),
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(500).optional(),
  minimumBehavior: z.string().trim().min(2).max(240),
  frequency: z.string().trim().min(2).max(100),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cadence: z.enum(["weekly", "monthly"]),
});

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function newOwnerToken() {
  return randomBytes(24).toString("hex");
}

function dateFromInput(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) throw new TRPCError({ code: "BAD_REQUEST", message: "Please choose a valid date." });
  return date;
}

function publicResolution(resolution: Awaited<ReturnType<typeof getResolutionBySlug>>) {
  if (!resolution) return null;
  const { creatorTokenHash: _creatorTokenHash, ...safeResolution } = resolution;
  return safeResolution;
}

async function requireResolution(slug: string) {
  const resolution = await getResolutionBySlug(slug);
  if (!resolution) throw new TRPCError({ code: "NOT_FOUND", message: "That resolution could not be found." });
  return resolution;
}

async function requireOwner(slug: string, ownerToken: string) {
  const resolution = await getResolutionForOwner(slug, hashToken(ownerToken));
  if (!resolution) throw new TRPCError({ code: "UNAUTHORIZED", message: "This private link is no longer valid." });
  return resolution;
}

export const appRouter = router({
  system: systemRouter,
  momentum: router({
    preview: publicProcedure.query(async () => ({
      current: await getStarterMomentum(),
      modeledPairedResolutions: 96,
      modeledFriendTurns: 184,
    })),
  }),
  analytics: router({
    loop: adminProcedure.query(() => getLoopAnalytics()),
  }),
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  resolutions: router({
    create: publicProcedure.input(resolutionInput).mutation(async ({ input }) => {
      const ownerToken = newOwnerToken();
      const resolution = await createResolution({
        slug: nanoid(10),
        creatorName: input.creatorName,
        title: input.title,
        description: input.description,
        minimumBehavior: input.minimumBehavior,
        frequency: input.frequency,
        startDate: dateFromInput(input.startDate),
        endDate: dateFromInput(input.endDate),
        cadence: input.cadence,
        creatorTokenHash: hashToken(ownerToken),
      });
      await recordProductEvent({ eventType: "resolution_created", resolutionId: resolution.id });
      return { resolution: publicResolution(resolution), ownerToken };
    }),

    bySlug: publicProcedure.input(z.object({ slug: z.string().min(4).max(32) })).query(async ({ input }) => {
      const resolution = await requireResolution(input.slug);
      const messages = await getMessagesForResolution(resolution.id);
      return {
        resolution: publicResolution(resolution),
        messageCount: messages.length,
      };
    }),

    owner: publicProcedure.input(z.object({ slug: z.string().min(4).max(32), ownerToken: z.string().min(20).max(100) })).query(async ({ input }) => {
      const resolution = await requireOwner(input.slug, input.ownerToken);
      return {
        resolution: publicResolution(resolution),
        messages: await getMessagesForResolution(resolution.id),
        checkIns: await getCheckInsForResolution(resolution.id),
      };
    }),

    addMessage: publicProcedure.input(z.object({
      slug: z.string().min(4).max(32),
      senderName: z.string().trim().min(1).max(120),
      promptType: z.enum(promptTypes),
      body: z.string().trim().min(3).max(800),
      isAnonymous: z.boolean().default(false),
    })).mutation(async ({ input }) => {
      const resolution = await requireResolution(input.slug);
      const message = await addResolutionMessage({
        resolutionId: resolution.id,
        senderName: input.senderName,
        promptType: input.promptType,
        body: input.body,
        isAnonymous: input.isAnonymous ? 1 : 0,
      });
      await recordProductEvent({
        eventType: "friend_message_submitted",
        resolutionId: resolution.id,
        sourceMessageId: message.id,
        metadata: JSON.stringify({ promptType: input.promptType }),
      });
      return { messageId: message.id, slug: resolution.slug };
    }),

    deleteMessage: publicProcedure.input(z.object({
      slug: z.string().min(4).max(32),
      ownerToken: z.string().min(20).max(100),
      messageId: z.number().int().positive(),
    })).mutation(async ({ input }) => {
      const resolution = await requireOwner(input.slug, input.ownerToken);
      await deleteResolutionMessage(input.messageId, resolution.id);
      await recordProductEvent({ eventType: "message_deleted", resolutionId: resolution.id, sourceMessageId: input.messageId });
      return { success: true } as const;
    }),

    checkIn: publicProcedure.input(z.object({
      slug: z.string().min(4).max(32),
      ownerToken: z.string().min(20).max(100),
      periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      status: z.enum(checkInStatuses),
      note: z.string().trim().max(500).optional(),
    })).mutation(async ({ input }) => {
      const resolution = await requireOwner(input.slug, input.ownerToken);
      const checkIn = await addCheckIn({
        resolutionId: resolution.id,
        periodStart: dateFromInput(input.periodStart),
        periodEnd: dateFromInput(input.periodEnd),
        status: input.status,
        note: input.note,
      });
      await updateResolutionStatus(resolution.id, input.status === "on_track" ? "active" : input.status);
      await recordProductEvent({ eventType: "weekly_checkin_submitted", resolutionId: resolution.id, metadata: JSON.stringify({ status: input.status }) });
      return { checkInId: checkIn.id };
    }),

    copy: publicProcedure.input(resolutionInput.extend({
      sourceSlug: z.string().min(4).max(32),
      sourceMessageId: z.number().int().positive().optional(),
    })).mutation(async ({ input }) => {
      const source = await requireResolution(input.sourceSlug);
      const ownerToken = newOwnerToken();
      const resolution = await createResolution({
        slug: nanoid(10),
        creatorName: input.creatorName,
        title: input.title,
        description: input.description,
        minimumBehavior: input.minimumBehavior,
        frequency: input.frequency,
        startDate: dateFromInput(input.startDate),
        endDate: dateFromInput(input.endDate),
        cadence: input.cadence,
        creatorTokenHash: hashToken(ownerToken),
      });
      await recordProductEvent({
        eventType: "resolution_copied",
        resolutionId: resolution.id,
        sourceResolutionId: source.id,
        sourceMessageId: input.sourceMessageId,
      });
      await recordReferral({
        sourceResolutionId: source.id,
        sourceMessageId: input.sourceMessageId,
        targetResolutionId: resolution.id,
        kind: "adapt",
      });
      return { resolution: publicResolution(resolution), ownerToken };
    }),

    report: publicProcedure.input(z.object({
      slug: z.string().min(4).max(32),
      messageId: z.number().int().positive().optional(),
      reason: z.enum(["harassment", "spam", "privacy", "other"]),
      note: z.string().trim().max(500).optional(),
    })).mutation(async ({ input }) => {
      const resolution = await requireResolution(input.slug);
      await createAbuseReport({
        resolutionId: resolution.id,
        messageId: input.messageId,
        reason: input.reason,
        note: input.note,
      });
      await recordProductEvent({ eventType: "abuse_reported", resolutionId: resolution.id, sourceMessageId: input.messageId, metadata: JSON.stringify({ reason: input.reason }) });
      return { success: true } as const;
    }),

    trackShare: publicProcedure.input(z.object({
      slug: z.string().min(4).max(32),
      channel: z.string().trim().max(40).default("copy_link"),
    })).mutation(async ({ input }) => {
      const resolution = await requireResolution(input.slug);
      await recordProductEvent({ eventType: "resolution_shared", resolutionId: resolution.id, shareChannel: input.channel });
      return { success: true } as const;
    }),
  }),
});

export type AppRouter = typeof appRouter;
