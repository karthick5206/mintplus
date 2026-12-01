import { Module } from '@nestjs/common';
import { AdminAuthModule } from '../auth/admin-auth.module.js';
import { InvoicesModule } from '../../invoices/invoices.module.js';
import { StockAlertsModule } from '../../stock-alerts/stock-alerts.module.js';
import { AdminReturnsController } from './admin-returns.controller.js';
import { AdminReturnsService } from './admin-returns.service.js';

@Module({
  imports: [AdminAuthModule, InvoicesModule, StockAlertsModule],
  controllers: [AdminReturnsController],
  providers: [AdminReturnsService],
})
export class AdminReturnsModule {}
