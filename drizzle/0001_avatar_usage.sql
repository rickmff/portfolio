CREATE TABLE `avatar_usage` (
	`key` text(96) PRIMARY KEY NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	`day` text(10) NOT NULL
);
