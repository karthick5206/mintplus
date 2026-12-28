-- CreateEnum
CREATE TYPE "ProductApproval" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterEnum
ALTER TYPE "AdminRole" ADD VALUE 'VENDOR';

-- AlterTable
ALTER TABLE "admin_users" ADD COLUMN     "vendor_id" TEXT;

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "approval_note" TEXT,
ADD COLUMN     "approval_status" "ProductApproval" NOT NULL DEFAULT 'APPROVED';

-- CreateIndex
CREATE INDEX "admin_users_vendor_id_idx" ON "admin_users"("vendor_id");

-- AddForeignKey
ALTER TABLE "admin_users" ADD CONSTRAINT "admin_users_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;
