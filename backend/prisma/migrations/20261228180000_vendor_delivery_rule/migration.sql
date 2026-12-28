-- Seller-level delivery rule (replaces per-product delivery cost when enabled).
ALTER TABLE "vendors" ADD COLUMN "delivery_rule_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "delivery_charge" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "free_delivery_above" DECIMAL(10,2),
ADD COLUMN "outside_tn_charge" DECIMAL(10,2) NOT NULL DEFAULT 0;
