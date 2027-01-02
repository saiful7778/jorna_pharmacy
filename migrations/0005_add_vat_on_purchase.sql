ALTER TABLE `purchases` ADD `vat_percent` real;--> statement-breakpoint
ALTER TABLE `purchases` ADD `vat_amount` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `purchase_items` ADD `vat_percent` real;--> statement-breakpoint
ALTER TABLE `purchase_items` ADD `vat_amount` real DEFAULT 0 NOT NULL;