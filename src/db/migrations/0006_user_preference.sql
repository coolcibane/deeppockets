CREATE TABLE `user_preference` (
	`preference_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`pref_type` text NOT NULL,
	`pref_key` text NOT NULL,
	`pref_value` text NOT NULL,
	`created_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `app_user`(`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "preference_type_known" CHECK(pref_type IN ('STYLE','COLOUR','STORE','HOBBY','QUESTIONNAIRE','CATEGORY')),
	CONSTRAINT "preference_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_preference_unique_per_user` ON `user_preference` (`user_id`,`pref_type`,`pref_key`);