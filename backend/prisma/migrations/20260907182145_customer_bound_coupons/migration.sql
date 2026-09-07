-- AlterTable
ALTER TABLE "coupons" ADD COLUMN "customer_id" TEXT,
ADD COLUMN "redeemed_at" TIMESTAMP(3);

-- AddForeignKey
ALTER TABLE "coupons" ADD CONSTRAINT "coupons_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
