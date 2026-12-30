ALTER TABLE `purchases` RENAME COLUMN `subtotal` TO `subtotal_amount`;--> statement-breakpoint
ALTER TABLE `purchases` RENAME COLUMN `discount` TO `discount_amount`;--> statement-breakpoint
ALTER TABLE `sales` RENAME COLUMN `subtotal` TO `subtotal_amount`;--> statement-breakpoint
ALTER TABLE `sales` RENAME COLUMN `discount` TO `discount_amount`;--> statement-breakpoint
CREATE TRIGGER `purchase_paid_insert_chk` BEFORE INSERT ON `purchases` WHEN NEW.`paid_amount` < 0 OR NEW.`paid_amount` > NEW.`total_amount` BEGIN SELECT RAISE(ABORT, 'Purchase paid amount cannot exceed total amount'); END;--> statement-breakpoint
CREATE TRIGGER `purchase_paid_update_chk` BEFORE UPDATE OF `paid_amount`, `total_amount` ON `purchases` WHEN NEW.`paid_amount` < 0 OR NEW.`paid_amount` > NEW.`total_amount` BEGIN SELECT RAISE(ABORT, 'Purchase paid amount cannot exceed total amount'); END;--> statement-breakpoint
CREATE TRIGGER `sale_paid_insert_chk` BEFORE INSERT ON `sales` WHEN NEW.`paid_amount` < 0 OR NEW.`paid_amount` > NEW.`total_amount` BEGIN SELECT RAISE(ABORT, 'Sale paid amount cannot exceed total amount'); END;--> statement-breakpoint
CREATE TRIGGER `sale_paid_update_chk` BEFORE UPDATE OF `paid_amount`, `total_amount` ON `sales` WHEN NEW.`paid_amount` < 0 OR NEW.`paid_amount` > NEW.`total_amount` BEGIN SELECT RAISE(ABORT, 'Sale paid amount cannot exceed total amount'); END;--> statement-breakpoint
