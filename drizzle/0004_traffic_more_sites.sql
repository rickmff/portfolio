INSERT INTO `sites` (`name`, `domain`, `site_tag`, `cover_url`, `sort`)
SELECT 'Menu Online', 'menuonline.site', '64d4341c5713422da9f07ae2c8b8f829', 'https://menuonline.site/opengraph-image', 4
WHERE NOT EXISTS (SELECT 1 FROM `sites` WHERE `domain` = 'menuonline.site');
--> statement-breakpoint
INSERT INTO `sites` (`name`, `domain`, `site_tag`, `cover_url`, `sort`)
SELECT 'HudRest', 'hudrest.com', '868f814f945e4569a661c337f1e0c9a7', 'https://hudrest.com/og_image.png', 5
WHERE NOT EXISTS (SELECT 1 FROM `sites` WHERE `domain` = 'hudrest.com');
