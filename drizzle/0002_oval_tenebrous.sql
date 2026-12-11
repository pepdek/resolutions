CREATE TABLE `abuseReports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`resolutionId` int NOT NULL,
	`messageId` int,
	`reason` enum('harassment','spam','privacy','other') NOT NULL,
	`note` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `abuseReports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `resolutionReferrals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sourceResolutionId` int NOT NULL,
	`sourceMessageId` int,
	`targetResolutionId` int NOT NULL,
	`kind` enum('copy','adapt') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `resolutionReferrals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `reports_resolution_idx` ON `abuseReports` (`resolutionId`);--> statement-breakpoint
CREATE INDEX `referrals_source_idx` ON `resolutionReferrals` (`sourceResolutionId`);--> statement-breakpoint
CREATE INDEX `referrals_target_idx` ON `resolutionReferrals` (`targetResolutionId`);