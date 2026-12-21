ALTER TABLE `posts` ADD `topic` text(40) DEFAULT '' NOT NULL;
--> statement-breakpoint
UPDATE `posts` SET `topic` = 'Design', `translations` = json_patch(`translations`, json_object('pt', json_object('topic', 'Design'))) WHERE `slug` = 'tabular-numbers' AND `topic` = '';
--> statement-breakpoint
UPDATE `posts` SET `topic` = 'Design', `translations` = json_patch(`translations`, json_object('pt', json_object('topic', 'Design'))) WHERE `slug` = 'nav-link-gaps' AND `topic` = '';
--> statement-breakpoint
UPDATE `posts` SET `topic` = 'Design', `translations` = json_patch(`translations`, json_object('pt', json_object('topic', 'Design'))) WHERE `slug` = 'concentric-corners' AND `topic` = '';
--> statement-breakpoint
UPDATE `posts` SET `topic` = 'Philosophy', `translations` = json_patch(`translations`, json_object('pt', json_object('topic', 'Filosofia'))) WHERE `slug` = 'whats-up-to-me' AND `topic` = '';
--> statement-breakpoint
UPDATE `posts` SET `topic` = 'Philosophy', `translations` = json_patch(`translations`, json_object('pt', json_object('topic', 'Filosofia'))) WHERE `slug` = 'luck-is-not-talent' AND `topic` = '';
--> statement-breakpoint
UPDATE `posts` SET `topic` = 'Philosophy', `translations` = json_patch(`translations`, json_object('pt', json_object('topic', 'Filosofia'))) WHERE `slug` = 'patterns-in-noise' AND `topic` = '';
--> statement-breakpoint
UPDATE `posts` SET `topic` = 'AI', `translations` = json_patch(`translations`, json_object('pt', json_object('topic', 'IA'))) WHERE `slug` = 'keep-the-brain-away-from-the-hands' AND `topic` = '';
--> statement-breakpoint
UPDATE `posts` SET `topic` = 'AI', `translations` = json_patch(`translations`, json_object('pt', json_object('topic', 'IA'))) WHERE `slug` = 'ai-changed-where-i-spend-my-time' AND `topic` = '';
--> statement-breakpoint
UPDATE `posts` SET `topic` = 'Fintech', `translations` = json_patch(`translations`, json_object('pt', json_object('topic', 'Fintech'))) WHERE `slug` = 'fintech-2026-the-next-customer-is-an-agent' AND `topic` = '';
--> statement-breakpoint
UPDATE `posts` SET `topic` = 'Engineering', `translations` = json_patch(`translations`, json_object('pt', json_object('topic', 'Engenharia'))) WHERE `slug` = '50-things-i-wish-id-known-earlier' AND `topic` = '';
