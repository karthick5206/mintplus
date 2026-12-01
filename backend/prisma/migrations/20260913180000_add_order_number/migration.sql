-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "order_number" TEXT;

-- CreateTable
CREATE TABLE "order_sequences" (
    "financial_year" TEXT NOT NULL,
    "last_number" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "order_sequences_pkey" PRIMARY KEY ("financial_year")
);

-- CreateIndex
CREATE UNIQUE INDEX "orders_order_number_key" ON "orders"("order_number");
