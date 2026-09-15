CREATE TABLE `allowance` (
	`allowance_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`period_start` text NOT NULL,
	`period_end` text NOT NULL,
	`payout_status` text DEFAULT 'ACTIVE' NOT NULL,
	`source` text DEFAULT 'MANUAL' NOT NULL,
	`is_closed` integer DEFAULT false NOT NULL,
	`closed_at` integer,
	`created_at` integer NOT NULL,
	`disbursed_on` text,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `app_user`(`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "allowance_amount_positive" CHECK(amount_cents > 0),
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
	`onboarded_at` integer,
	`created_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "app_user_display_name_length" CHECK(length(display_name) BETWEEN 1 AND 60),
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
	`created_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`allowance_id`) REFERENCES `allowance`(`allowance_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`template_id`) REFERENCES `user_pocket_template`(`template_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "pocket_allocated_non_negative" CHECK(allocated_amount >= 0),
	CONSTRAINT "pocket_carried_in_non_negative" CHECK(carried_in_amount >= 0),
	CONSTRAINT "pocket_spent_non_negative" CHECK(spent_amount >= 0),
	CONSTRAINT "pocket_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_pocket_allowance_template` ON `budget_pocket` (`allowance_id`,`template_id`);--> statement-breakpoint
CREATE INDEX `idx_pocket_allowance` ON `budget_pocket` (`allowance_id`);--> statement-breakpoint
CREATE INDEX `idx_pocket_template` ON `budget_pocket` (`template_id`);--> statement-breakpoint
CREATE TABLE `pocket_rollover` (
	`rollover_id` text PRIMARY KEY NOT NULL,
	`from_pocket_id` text NOT NULL,
	`to_pocket_id` text,
	`to_goal_id` text,
	`amount_cents` integer NOT NULL,
	`action_taken` text NOT NULL,
	`closed_at` integer NOT NULL,
	`was_user_override` integer DEFAULT false NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`from_pocket_id`) REFERENCES `budget_pocket`(`pocket_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`to_pocket_id`) REFERENCES `budget_pocket`(`pocket_id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`to_goal_id`) REFERENCES `savings_goal`(`goal_id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "rollover_amount_positive" CHECK(amount_cents > 0),
	CONSTRAINT "rollover_action_taken" CHECK(action_taken IN ('CARRY_OVER','SWEEP_TO_SAVINGS','RESET')),
	CONSTRAINT "rollover_destination_matches_action" CHECK((action_taken = 'CARRY_OVER'       AND to_pocket_id IS NOT NULL AND to_goal_id IS NULL)
       OR (action_taken = 'SWEEP_TO_SAVINGS' AND to_goal_id   IS NOT NULL AND to_pocket_id IS NULL)
       OR (action_taken = 'RESET'            AND to_pocket_id IS NULL     AND to_goal_id IS NULL)),
	CONSTRAINT "rollover_distinct_pockets" CHECK(to_pocket_id IS NULL OR from_pocket_id <> to_pocket_id),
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
	`is_default_sweep` integer DEFAULT false NOT NULL,
	`is_system` integer DEFAULT false NOT NULL,
	`target_date` text,
	`achieved_at` integer,
	`created_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `app_user`(`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "goal_name_length" CHECK(length(name) BETWEEN 1 AND 60),
	CONSTRAINT "goal_target_positive" CHECK(target_amount > 0),
	CONSTRAINT "goal_saved_non_negative" CHECK(saved_amount >= 0),
	CONSTRAINT "goal_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE INDEX `idx_goal_user` ON `savings_goal` (`user_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_goal_one_default_per_user` ON `savings_goal` (`user_id`) WHERE is_default_sweep;--> statement-breakpoint
CREATE TABLE `transaction_record` (
	`transaction_id` text PRIMARY KEY NOT NULL,
	`pocket_id` text NOT NULL,
	`product_id` text,
	`retailer_id` text,
	`amount_cents` integer NOT NULL,
	`description` text,
	`occurred_at` integer NOT NULL,
	`entry_method` text DEFAULT 'MANUAL' NOT NULL,
	`ocr_confidence` real,
	`was_override` integer DEFAULT false NOT NULL,
	`override_reason` text,
	`voided_at` integer,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`pocket_id`) REFERENCES `budget_pocket`(`pocket_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "transaction_amount_positive" CHECK(amount_cents > 0),
	CONSTRAINT "transaction_description_length" CHECK(description IS NULL OR length(description) <= 120),
	CONSTRAINT "transaction_ocr_confidence_range" CHECK(ocr_confidence IS NULL OR (ocr_confidence BETWEEN 0 AND 1)),
	CONSTRAINT "transaction_entry_method" CHECK(entry_method IN ('MANUAL','OCR')),
	CONSTRAINT "transaction_override_reason_required" CHECK(was_override = 0 OR override_reason IS NOT NULL),
	CONSTRAINT "transaction_ocr_confidence_present_for_ocr" CHECK(entry_method <> 'OCR' OR ocr_confidence IS NOT NULL),
	CONSTRAINT "transaction_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE INDEX `idx_transaction_pocket_occurred` ON `transaction_record` (`pocket_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `idx_transaction_product` ON `transaction_record` (`product_id`);--> statement-breakpoint
CREATE INDEX `idx_transaction_sync` ON `transaction_record` (`sync_status`);--> statement-breakpoint
CREATE TABLE `user_pocket_template` (
	`template_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`is_essential` integer DEFAULT false NOT NULL,
	`colour_index` integer DEFAULT 0 NOT NULL,
	`display_order` integer DEFAULT 0 NOT NULL,
	`rollover_policy` text DEFAULT 'CARRY_OVER' NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `app_user`(`user_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "template_name_length" CHECK(length(name) BETWEEN 1 AND 40),
	CONSTRAINT "template_colour_index_range" CHECK(colour_index BETWEEN 0 AND 9),
	CONSTRAINT "template_rollover_policy" CHECK(rollover_policy IN ('CARRY_OVER','SWEEP_TO_SAVINGS','RESET')),
	CONSTRAINT "template_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_template_user_name` ON `user_pocket_template` (`user_id`,`name`);--> statement-breakpoint
CREATE INDEX `idx_template_user_active` ON `user_pocket_template` (`user_id`,`is_active`,`display_order`);