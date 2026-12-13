CREATE TABLE `events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`pactId` integer NOT NULL,
	`browserKey` text NOT NULL,
	`day` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `event_once_idx` ON `events` (`kind`,`pactId`,`browserKey`,`day`);--> statement-breakpoint
CREATE TABLE `notes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pactId` integer NOT NULL,
	`slot` integer NOT NULL,
	`browserKey` text NOT NULL,
	`fromName` text NOT NULL,
	`body` text NOT NULL,
	`wrapped` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `note_slot_idx` ON `notes` (`pactId`,`slot`);--> statement-breakpoint
CREATE UNIQUE INDEX `note_writer_idx` ON `notes` (`pactId`,`browserKey`);--> statement-breakpoint
ALTER TABLE `pacts` ADD `code` text;--> statement-breakpoint
ALTER TABLE `pacts` ADD `source` text;--> statement-breakpoint
CREATE UNIQUE INDEX `pacts_code_idx` ON `pacts` (`code`);
--> statement-breakpoint
UPDATE `pacts` SET `code` = upper(substr(hex(randomblob(4)), 1, 6)) WHERE `code` IS NULL;
