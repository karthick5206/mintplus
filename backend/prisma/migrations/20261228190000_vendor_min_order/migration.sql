-- Optional minimum order per seller.
ALTER TABLE "vendors" ADD COLUMN "min_order_amount" DECIMAL(10,2);
