CREATE TABLE `wallets` (
	`keyHash` text PRIMARY KEY NOT NULL,
	`balance` integer DEFAULT 0 NOT NULL
);
