CREATE TABLE `limits` (
	`key` text PRIMARY KEY NOT NULL,
	`n` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `takes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pactId` integer NOT NULL,
	`browserKey` text NOT NULL,
	`take` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `take_once_idx` ON `takes` (`pactId`,`browserKey`);--> statement-breakpoint
ALTER TABLE `pacts` ADD `hidden` integer DEFAULT false NOT NULL;