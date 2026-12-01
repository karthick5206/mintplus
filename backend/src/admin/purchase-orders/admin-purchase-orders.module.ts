import { Module } from '@nestjs/common';
import { AdminAuthModule } from '../auth/admin-auth.module.js';
import { StockAlertsModule } from '../../stock-alerts/stock-alerts.module.js';
import { AdminPurchaseOrdersController } from './admin-purchase-orders.controller.js';
import { AdminPurchaseOrdersService } from './admin-purchase-orders.service.js';

@Module({
  imports: [AdminAuthModule, StockAlertsModule],
  controllers: [AdminPurchaseOrdersController],
  providers: [AdminPurchaseOrdersService],
})
export class AdminPurchaseOrdersModule {}
