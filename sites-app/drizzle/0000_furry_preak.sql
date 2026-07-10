CREATE TABLE `question_overrides` (
	`question_id` text PRIMARY KEY NOT NULL,
	`question_json` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `quiz_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`player_key` text NOT NULL,
	`nickname` text,
	`status` text DEFAULT 'active' NOT NULL,
	`started_at` text NOT NULL,
	`completed_at` text,
	`total_score` integer DEFAULT 0 NOT NULL,
	`fill_score` integer DEFAULT 0 NOT NULL,
	`choice_score` integer DEFAULT 0 NOT NULL,
	`pixel_score` integer DEFAULT 0 NOT NULL,
	`questions_json` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `suggested_answers` (
	`id` text PRIMARY KEY NOT NULL,
	`question_id` text NOT NULL,
	`question_prompt` text NOT NULL,
	`player_key` text NOT NULL,
	`raw_answer` text NOT NULL,
	`normalized_answers_json` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text NOT NULL,
	`reviewed_at` text
);
