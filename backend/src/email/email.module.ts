import { Module } from '@nestjs/common';
import { InvoicesModule } from '../invoices/invoices.module.js';
import { EmailService } from './email.service.js';

@Module({
  imports: [InvoicesModule],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}
