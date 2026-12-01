-- AlterTable
ALTER TABLE "returns" ADD COLUMN     "credit_note_id" TEXT;

-- AddForeignKey
ALTER TABLE "returns" ADD CONSTRAINT "returns_credit_note_id_fkey" FOREIGN KEY ("credit_note_id") REFERENCES "credit_notes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
