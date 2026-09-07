CREATE TABLE `allowance` (
	`allowance_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`period_start` text NOT NULL,
	`period_end` text NOT NULL,
	`total_amount` integer NOT NULL,
	`disbursed_on` text,
	`payout_status` text NOT NULL,
	`source` text DEFAULT 'MANUAL' NOT NULL,
	`is_closed` integer DEFAULT false NOT NULL,
	`closed_at` integer,
	`created_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `app_user`(`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "allowance_total_non_negative" CHECK(total_amount >= 0),
	CONSTRAINT "allowance_period_ordered" CHECK(period_end > period_start),
	CONSTRAINT "allowance_payout_status" CHECK(payout_status IN ('ACTIVE','PENDING','DELAYED')),
	CONSTRAINT "allowance_source" CHECK(source IN ('MANUAL','IMPORTED')),
	CONSTRAINT "allowance_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_allowance_one_per_period` ON `allowance` (`user_id`,`period_start`);--> statement-breakpoint
CREATE INDEX `idx_allowance_user_period` ON `allowance` (`user_id`,`period_start`);--> statement-breakpoint
CREATE TABLE `app_user` (
	`user_id` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`pin_hash` text NOT NULL,
	`biometric_enabled` integer DEFAULT false NOT NULL,
	`onboarding_complete` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "app_user_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE TABLE `budget_pocket` (
	`pocket_id` text PRIMARY KEY NOT NULL,
	`allowance_id` text NOT NULL,
	`template_id` text NOT NULL,
	`allocated_amount` integer DEFAULT 0 NOT NULL,
	`carried_in_amount` integer DEFAULT 0 NOT NULL,
	`spent_amount` integer DEFAULT 0 NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`allowance_id`) REFERENCES `allowance`(`allowance_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`template_id`) REFERENCES `user_pocket_template`(`template_id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "pocket_allocated_non_negative" CHECK(allocated_amount >= 0),
	CONSTRAINT "pocket_carried_in_non_negative" CHECK(carried_in_amount >= 0),
	CONSTRAINT "pocket_spent_non_negative" CHECK(spent_amount >= 0),
	CONSTRAINT "pocket_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_pocket_allowance_template` ON `budget_pocket` (`allowance_id`,`template_id`);--> statement-breakpoint
CREATE INDEX `idx_pocket_allowance` ON `budget_pocket` (`allowance_id`);--> statement-breakpoint
CREATE TABLE `pocket_rollover` (
	`rollover_id` text PRIMARY KEY NOT NULL,
	`from_pocket_id` text NOT NULL,
	`to_pocket_id` text,
	`goal_id` text,
	`surplus_amount` integer NOT NULL,
	`action_taken` text NOT NULL,
	`was_user_override` integer DEFAULT false NOT NULL,
	`applied_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`from_pocket_id`) REFERENCES `budget_pocket`(`pocket_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`to_pocket_id`) REFERENCES `budget_pocket`(`pocket_id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`goal_id`) REFERENCES `savings_goal`(`goal_id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "rollover_surplus_non_negative" CHECK(surplus_amount >= 0),
	CONSTRAINT "rollover_action_taken" CHECK(action_taken IN ('CARRY_OVER','SWEEP_TO_SAVINGS','RESET')),
	CONSTRAINT "rollover_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_rollover_from` ON `pocket_rollover` (`from_pocket_id`);--> statement-breakpoint
CREATE INDEX `idx_rollover_to` ON `pocket_rollover` (`to_pocket_id`);--> statement-breakpoint
CREATE TABLE `savings_goal` (
	`goal_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`target_amount` integer NOT NULL,
	`saved_amount` integer DEFAULT 0 NOT NULL,
	`target_date` text,
	`is_default_sweep` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `app_user`(`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "goal_target_positive" CHECK(target_amount > 0),
	CONSTRAINT "goal_saved_non_negative" CHECK(saved_amount >= 0),
	CONSTRAINT "goal_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE INDEX `idx_goal_user` ON `savings_goal` (`user_id`);--> statement-breakpoint
CREATE TABLE `transaction_record` (
	`transaction_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`pocket_id` text NOT NULL,
	`amount` integer NOT NULL,
	`description` text,
	`occurred_at` integer NOT NULL,
	`entry_method` text DEFAULT 'MANUAL' NOT NULL,
	`ocr_confidence` real,
	`was_override` integer DEFAULT false NOT NULL,
	`voided_at` integer,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `app_user`(`user_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`pocket_id`) REFERENCES `budget_pocket`(`pocket_id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "transaction_amount_positive" CHECK(amount > 0),
	CONSTRAINT "transaction_ocr_confidence_range" CHECK(ocr_confidence IS NULL OR (ocr_confidence BETWEEN 0 AND 1)),
	CONSTRAINT "transaction_entry_method" CHECK(entry_method IN ('MANUAL','OCR')),
	CONSTRAINT "transaction_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE INDEX `idx_transaction_pocket` ON `transaction_record` (`pocket_id`);--> statement-breakpoint
CREATE INDEX `idx_transaction_user_occurred` ON `transaction_record` (`user_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `idx_transaction_sync` ON `transaction_record` (`sync_status`);--> statement-breakpoint
CREATE TABLE `user_pocket_template` (
	`template_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`is_essential` integer DEFAULT false NOT NULL,
	`colour_index` integer NOT NULL,
	`display_order` integer NOT NULL,
	`rollover_policy` text DEFAULT 'CARRY_OVER' NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`archived_at` integer,
	`created_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `app_user`(`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "template_colour_index_range" CHECK(colour_index BETWEEN 0 AND 9),
	CONSTRAINT "template_rollover_policy" CHECK(rollover_policy IN ('CARRY_OVER','SWEEP_TO_SAVINGS','RESET')),
	CONSTRAINT "template_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_template_user_name` ON `user_pocket_template` (`user_id`,`name`);--> statement-breakpoint
CREATE INDEX `idx_template_user_active` ON `user_pocket_template` (`user_id`,`is_active`,`display_order`);