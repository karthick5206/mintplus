-- AlterTable
ALTER TABLE "vendors" ADD COLUMN     "about" TEXT,
ADD COLUMN     "instagram" TEXT,
ADD COLUMN     "logo_url" TEXT,
ADD COLUMN     "slug" TEXT,
ADD COLUMN     "tagline" TEXT,
ADD COLUMN     "whatsapp" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "vendors_slug_key" ON "vendors"("slug");

