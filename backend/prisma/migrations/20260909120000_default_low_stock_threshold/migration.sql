-- Data-only migration (no schema change): give every product that doesn't already have a
-- low-stock threshold a default of 5, so the CRM's low-stock flag and dashboard reminder work
-- out of the box without every product needing to be edited by hand first.
UPDATE "products" SET "low_stock_threshold" = 5 WHERE "low_stock_threshold" IS NULL;
