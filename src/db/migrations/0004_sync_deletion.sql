CREATE TABLE `sync_deletion` (
	`table_name` text NOT NULL,
	`row_id` text NOT NULL,
	`user_id` text NOT NULL,
	`deleted_at` integer NOT NULL,
	PRIMARY KEY(`table_name`, `row_id`)
);
