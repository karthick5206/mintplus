import { Module } from '@nestjs/common';
import { AdminAuthModule } from '../auth/admin-auth.module.js';
import { InvoicesModule } from '../../invoices/invoices.module.js';
import { AdminInvoicesController } from './admin-invoices.controller.js';
import { AdminInvoicesService } from './admin-invoices.service.js';

@Module({
  imports: [AdminAuthModule, InvoicesModule],
  controllers: [AdminInvoicesController],
  providers: [AdminInvoicesService],
})
export class AdminInvoicesModule {}
