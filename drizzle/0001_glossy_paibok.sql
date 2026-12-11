CREATE TABLE `productEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventType` varchar(80) NOT NULL,
	`resolutionId` int,
	`sourceResolutionId` int,
	`sourceMessageId` int,
	`shareChannel` varchar(40),
	`metadata` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `productEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `resolutionCheckIns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`resolutionId` int NOT NULL,
	`periodStart` date NOT NULL,
	`periodEnd` date NOT NULL,
	`status` enum('on_track','behind','restarting','completed') NOT NULL,
	`note` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `resolutionCheckIns_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `resolutionMessages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`resolutionId` int NOT NULL,
	`senderName` varchar(120) NOT NULL,
	`promptType` enum('encouragement','difficult_day','prediction','challenge') NOT NULL,
	`body` text NOT NULL,
	`isAnonymous` int NOT NULL DEFAULT 0,
	`deletedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `resolutionMessages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `resolutions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(32) NOT NULL,
	`creatorName` varchar(120) NOT NULL,
	`title` varchar(180) NOT NULL,
	`description` text,
	`minimumBehavior` varchar(240) NOT NULL,
	`frequency` varchar(100) NOT NULL,
	`startDate` date NOT NULL,
	`endDate` date NOT NULL,
	`cadence` enum('weekly','monthly') NOT NULL DEFAULT 'weekly',
	`status` enum('active','behind','restarting','completed') NOT NULL DEFAULT 'active',
	`creatorTokenHash` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `resolutions_id` PRIMARY KEY(`id`),
	CONSTRAINT `resolutions_slug_unique` UNIQUE(`slug`),
	CONSTRAINT `resolutions_creatorTokenHash_unique` UNIQUE(`creatorTokenHash`)
);
--> statement-breakpoint
CREATE INDEX `events_type_idx` ON `productEvents` (`eventType`);--> statement-breakpoint
CREATE INDEX `events_resolution_idx` ON `productEvents` (`resolutionId`);--> statement-breakpoint
CREATE INDEX `checkins_resolution_idx` ON `resolutionCheckIns` (`resolutionId`);--> statement-breakpoint
CREATE INDEX `messages_resolution_idx` ON `resolutionMessages` (`resolutionId`);--> statement-breakpoint
CREATE INDEX `resolutions_slug_idx` ON `resolutions` (`slug`);