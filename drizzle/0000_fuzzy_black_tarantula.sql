CREATE TABLE `abuseReports` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`resolutionId` integer NOT NULL,
	`messageId` integer,
	`reason` text NOT NULL,
	`note` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reports_resolution_idx` ON `abuseReports` (`resolutionId`);--> statement-breakpoint
CREATE TABLE `productEvents` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`eventType` text NOT NULL,
	`resolutionId` integer,
	`sourceResolutionId` integer,
	`sourceMessageId` integer,
	`shareChannel` text,
	`metadata` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `events_type_idx` ON `productEvents` (`eventType`);--> statement-breakpoint
CREATE INDEX `events_resolution_idx` ON `productEvents` (`resolutionId`);--> statement-breakpoint
CREATE TABLE `resolutionCheckIns` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`resolutionId` integer NOT NULL,
	`periodStart` integer NOT NULL,
	`periodEnd` integer NOT NULL,
	`status` text NOT NULL,
	`note` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `checkins_resolution_idx` ON `resolutionCheckIns` (`resolutionId`);--> statement-breakpoint
CREATE TABLE `resolutionMessages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`resolutionId` integer NOT NULL,
	`senderName` text NOT NULL,
	`promptType` text NOT NULL,
	`body` text NOT NULL,
	`isAnonymous` integer DEFAULT 0 NOT NULL,
	`deletedAt` integer,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `messages_resolution_idx` ON `resolutionMessages` (`resolutionId`);--> statement-breakpoint
CREATE TABLE `resolutionReferrals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`sourceResolutionId` integer NOT NULL,
	`sourceMessageId` integer,
	`targetResolutionId` integer NOT NULL,
	`kind` text NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `referrals_source_idx` ON `resolutionReferrals` (`sourceResolutionId`);--> statement-breakpoint
CREATE INDEX `referrals_target_idx` ON `resolutionReferrals` (`targetResolutionId`);--> statement-breakpoint
CREATE TABLE `resolutions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`creatorName` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`minimumBehavior` text NOT NULL,
	`frequency` text NOT NULL,
	`startDate` integer NOT NULL,
	`endDate` integer NOT NULL,
	`cadence` text DEFAULT 'weekly' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`creatorTokenHash` text NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL,
	`updatedAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `resolutions_slug_unique` ON `resolutions` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `resolutions_creatorTokenHash_unique` ON `resolutions` (`creatorTokenHash`);--> statement-breakpoint
CREATE INDEX `resolutions_slug_idx` ON `resolutions` (`slug`);