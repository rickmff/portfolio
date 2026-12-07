CREATE TABLE `site_days` (
	`site_id` integer NOT NULL,
	`day` text(10) NOT NULL,
	`views` integer DEFAULT 0 NOT NULL,
	`visitors` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`site_id`, `day`)
);
--> statement-breakpoint
CREATE TABLE `site_visitors` (
	`site_id` integer NOT NULL,
	`day` text(10) NOT NULL,
	`hash` text(24) NOT NULL,
	PRIMARY KEY(`site_id`, `day`, `hash`)
);
--> statement-breakpoint
CREATE TABLE `sites` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`key` text(60) NOT NULL,
	`name` text(120) NOT NULL,
	`domains` text NOT NULL,
	`cover_url` text,
	`project_id` integer,
	`sort` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sites_key_unique` ON `sites` (`key`);--> statement-breakpoint
INSERT OR IGNORE INTO `sites` (`key`, `name`, `domains`, `cover_url`, `project_id`, `sort`) VALUES
	('portfolio', 'rickmff.com', 'rickmff.com, www.rickmff.com', '/og', NULL, 0),
	('lano', 'Lano', 'uselano.ai, www.uselano.ai', NULL, (SELECT `id` FROM `projects` WHERE `slug` = 'lano'), 1),
	('georankup', 'GeoRankUp', 'georankup.com, www.georankup.com', NULL, (SELECT `id` FROM `projects` WHERE `slug` = 'georankup'), 2),
	('quire', 'Quire', 'quire.fyi, www.quire.fyi', NULL, (SELECT `id` FROM `projects` WHERE `slug` = 'quire'), 3);
