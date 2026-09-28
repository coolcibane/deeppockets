CREATE TABLE `shopping_list` (
	`list_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`template_id` text NOT NULL,
	`name` text NOT NULL,
	`logged_transaction_id` text,
	`logged_at` integer,
	`created_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `app_user`(`user_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`template_id`) REFERENCES `user_pocket_template`(`template_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`logged_transaction_id`) REFERENCES `transaction_record`(`transaction_id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "list_name_length" CHECK(length(name) BETWEEN 1 AND 60),
	CONSTRAINT "list_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE INDEX `idx_list_user` ON `shopping_list` (`user_id`,`logged_at`);--> statement-breakpoint
CREATE TABLE `shopping_list_item` (
	`item_id` text PRIMARY KEY NOT NULL,
	`list_id` text NOT NULL,
	`product_id` text,
	`retailer_id` text,
	`name` text NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`price_cents` integer,
	`checked_at` integer,
	`position` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`list_id`) REFERENCES `shopping_list`(`list_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "list_item_name_length" CHECK(length(name) BETWEEN 1 AND 120),
	CONSTRAINT "list_item_quantity_positive" CHECK(quantity > 0),
	CONSTRAINT "list_item_price_positive" CHECK(price_cents IS NULL OR price_cents > 0),
	CONSTRAINT "list_item_sync_status" CHECK(sync_status IN ('PENDING','SYNCED','CONFLICT'))
);
--> statement-breakpoint
CREATE INDEX `idx_list_item_list` ON `shopping_list_item` (`list_id`,`position`);