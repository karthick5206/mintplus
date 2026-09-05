-- AlterTable
ALTER TABLE "orders" ADD COLUMN "cancel_reason" TEXT,
ADD COLUMN "cancelled_at" TIMESTAMP(3),
ADD COLUMN "admin_note" TEXT;
