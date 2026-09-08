-- CreateTable
CREATE TABLE "credit_notes" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "sequence_no" SERIAL NOT NULL,
    "reason" TEXT NOT NULL,
    "taxable_adjustment" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "cgst_adjustment" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "sgst_adjustment" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "igst_adjustment" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "total_adjustment" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "credit_notes_sequence_no_key" ON "credit_notes"("sequence_no");

-- AddForeignKey
ALTER TABLE "credit_notes" ADD CONSTRAINT "credit_notes_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
