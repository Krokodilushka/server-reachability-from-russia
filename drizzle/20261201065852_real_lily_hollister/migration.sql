CREATE TABLE `auth_challenges` (
	`id` text PRIMARY KEY,
	`purpose` text NOT NULL,
	`challenge` text NOT NULL,
	`sessionId` text,
	`expiresAt` integer NOT NULL,
	CONSTRAINT `fk_auth_challenges_sessionId_admin_sessions_id_fk` FOREIGN KEY (`sessionId`) REFERENCES `admin_sessions`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `check_runs` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`projectId` integer NOT NULL,
	`targetUrl` text NOT NULL,
	`startedAt` integer NOT NULL,
	`finishedAt` integer NOT NULL,
	`russianPassed` integer NOT NULL,
	`russianTotal` integer NOT NULL,
	`foreignPassed` integer NOT NULL,
	`foreignTotal` integer NOT NULL,
	CONSTRAINT `fk_check_runs_projectId_projects_id_fk` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `probe_locations` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`name` text NOT NULL UNIQUE,
	`country` text NOT NULL,
	`asn` integer
);
--> statement-breakpoint
CREATE TABLE `passkeys` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`publicKey` text NOT NULL,
	`counter` integer NOT NULL,
	`createdAt` integer NOT NULL,
	`lastUsedAt` integer
);
--> statement-breakpoint
CREATE TABLE `probe_results` (
	`runId` integer NOT NULL,
	`locationId` integer NOT NULL,
	`locationName` text NOT NULL,
	`country` text NOT NULL,
	`asn` integer,
	`success` integer NOT NULL,
	`error` text,
	`httpStatus` integer,
	`receivedBytes` integer NOT NULL,
	`durationMs` integer NOT NULL,
	CONSTRAINT `probe_results_pk` PRIMARY KEY(`runId`, `locationId`),
	CONSTRAINT `fk_probe_results_runId_check_runs_id_fk` FOREIGN KEY (`runId`) REFERENCES `check_runs`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `project_locations` (
	`projectId` integer NOT NULL,
	`locationId` integer NOT NULL,
	CONSTRAINT `project_locations_pk` PRIMARY KEY(`projectId`, `locationId`),
	CONSTRAINT `fk_project_locations_projectId_projects_id_fk` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_project_locations_locationId_probe_locations_id_fk` FOREIGN KEY (`locationId`) REFERENCES `probe_locations`(`id`) ON DELETE RESTRICT
);
--> statement-breakpoint
CREATE TABLE `project_recipients` (
	`projectId` integer NOT NULL,
	`recipientId` integer NOT NULL,
	CONSTRAINT `project_recipients_pk` PRIMARY KEY(`projectId`, `recipientId`),
	CONSTRAINT `fk_project_recipients_projectId_projects_id_fk` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_project_recipients_recipientId_telegram_recipients_id_fk` FOREIGN KEY (`recipientId`) REFERENCES `telegram_recipients`(`id`) ON DELETE RESTRICT
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`name` text NOT NULL,
	`url` text NOT NULL,
	`intervalMinutes` integer NOT NULL,
	`enabled` integer NOT NULL,
	`expectedBytes` integer NOT NULL,
	`expectedSha256` text NOT NULL,
	`nextRunAt` integer NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `telegram_recipients` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`name` text NOT NULL UNIQUE,
	`chatId` text NOT NULL,
	`threadId` integer
);
--> statement-breakpoint
CREATE TABLE `admin_sessions` (
	`id` text PRIMARY KEY,
	`expiresAt` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY,
	`geonodeUser` text DEFAULT '' NOT NULL,
	`geonodePassword` text DEFAULT '' NOT NULL,
	`telegramToken` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `check_runs_project` ON `check_runs` (`projectId`,`id`);--> statement-breakpoint
CREATE INDEX `check_runs_retention` ON `check_runs` (`finishedAt`);--> statement-breakpoint
CREATE INDEX `projects_schedule` ON `projects` (`enabled`,`nextRunAt`);