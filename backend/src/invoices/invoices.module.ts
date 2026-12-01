import { Module } from '@nestjs/common';
import { InvoiceController } from './invoice.controller.js';
import { InvoiceService } from './invoice.service.js';
import { InvoicePdfService } from './invoice-pdf.service.js';
import { CreditNoteController } from './credit-note.controller.js';
import { CreditNoteService } from './credit-note.service.js';

@Module({
  controllers: [InvoiceController, CreditNoteController],
  providers: [InvoiceService, InvoicePdfService, CreditNoteService],
  exports: [InvoiceService, InvoicePdfService, CreditNoteService],
})
export class InvoicesModule {}
