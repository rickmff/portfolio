DROP TABLE IF EXISTS `site_days`;
--> statement-breakpoint
DROP TABLE IF EXISTS `site_visitors`;
--> statement-breakpoint
DROP TABLE IF EXISTS `sites`;
--> statement-breakpoint
CREATE TABLE `sites` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text(120) NOT NULL,
	`domain` text(200) NOT NULL,
	`site_tag` text(64),
	`cover_url` text,
	`project_id` integer,
	`sort` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsec') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
INSERT INTO `sites` (`name`, `domain`, `cover_url`, `project_id`, `sort`) VALUES
	('rickmff.com', 'rickmff.com', '/og', NULL, 0),
	('Lano', 'uselano.ai', NULL, (SELECT `id` FROM `projects` WHERE `slug` = 'lano'), 1),
	('GeoRankUp', 'georankup.com', NULL, (SELECT `id` FROM `projects` WHERE `slug` = 'georankup'), 2),
	('Quire', 'quire.fyi', NULL, (SELECT `id` FROM `projects` WHERE `slug` = 'quire'), 3);
