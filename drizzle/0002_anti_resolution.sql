CREATE TABLE `flags` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pactId` integer NOT NULL,
	`reporterKey` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `flag_once_idx` ON `flags` (`pactId`,`reporterKey`);--> statement-breakpoint
CREATE TABLE `hits` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pactId` integer NOT NULL,
	`kind` text NOT NULL,
	`fromName` text,
	`note` text,
	`nodKey` text,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `hits_pact_idx` ON `hits` (`pactId`);--> statement-breakpoint
CREATE UNIQUE INDEX `hits_nod_idx` ON `hits` (`pactId`,`nodKey`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`sessionId` text NOT NULL,
	`pactId` integer NOT NULL,
	`sku` text NOT NULL,
	`payload` text NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_sessionId_unique` ON `orders` (`sessionId`);--> statement-breakpoint
CREATE TABLE `pacts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`ownerHash` text NOT NULL,
	`inviteCode` text NOT NULL,
	`name` text NOT NULL,
	`goal` text NOT NULL,
	`price` text NOT NULL,
	`firstGoal` text,
	`isPublic` integer NOT NULL,
	`ending` text,
	`epitaph` text,
	`endedAt` integer,
	`hitCount` integer DEFAULT 0 NOT NULL,
	`hasPass` integer DEFAULT false NOT NULL,
	`createdAt` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pacts_slug_unique` ON `pacts` (`slug`);--> statement-breakpoint
CREATE UNIQUE INDEX `pacts_ownerHash_unique` ON `pacts` (`ownerHash`);--> statement-breakpoint
CREATE INDEX `pacts_wall_idx` ON `pacts` (`isPublic`,`hitCount`);--> statement-breakpoint
CREATE TABLE `votes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`weekId` integer NOT NULL,
	`witnessId` integer NOT NULL,
	`accept` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vote_once_idx` ON `votes` (`weekId`,`witnessId`);--> statement-breakpoint
CREATE TABLE `weeks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pactId` integer NOT NULL,
	`week` integer NOT NULL,
	`answer` text NOT NULL,
	`excuse` text,
	`vetoed` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `week_once_idx` ON `weeks` (`pactId`,`week`);--> statement-breakpoint
CREATE TABLE `witnesses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pactId` integer NOT NULL,
	`seat` integer NOT NULL,
	`tokenHash` text NOT NULL,
	`name` text NOT NULL,
	`bs` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `witnesses_tokenHash_unique` ON `witnesses` (`tokenHash`);--> statement-breakpoint
CREATE UNIQUE INDEX `witness_seat_idx` ON `witnesses` (`pactId`,`seat`);