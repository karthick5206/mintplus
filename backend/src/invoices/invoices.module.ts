import { Module } from '@nestjs/common';
import { InvoiceController } from './invoice.controller.js';
import { InvoiceService } from './invoice.service.js';
import { CreditNoteController } from './credit-note.controller.js';
import { CreditNoteService } from './credit-note.service.js';

@Module({
  controllers: [InvoiceController, CreditNoteController],
  providers: [InvoiceService, CreditNoteService],
  exports: [InvoiceService, CreditNoteService],
})
export class InvoicesModule {}
