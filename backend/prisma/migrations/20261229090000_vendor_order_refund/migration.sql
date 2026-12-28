-- Refund record for cancelled parts of online-paid orders.
ALTER TABLE "vendor_orders" ADD COLUMN "refunded_amount" DECIMAL(10,2),
ADD COLUMN "refunded_at" TIMESTAMP(3),
ADD COLUMN "refund_note" TEXT;
