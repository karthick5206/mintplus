-- Run only after scripts/backfill-vendor-orders.ts has populated order_items.vendor_order_id
-- for every existing row (see the preceding migration's comment).
ALTER TABLE "order_items" ALTER COLUMN "vendor_order_id" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_vendor_order_id_fkey" FOREIGN KEY ("vendor_order_id") REFERENCES "vendor_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
