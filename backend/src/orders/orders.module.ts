import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CouponsModule } from '../coupons/coupons.module.js';
import { EmailModule } from '../email/email.module.js';
import { InvoicesModule } from '../invoices/invoices.module.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';
import { PAYMENT_GATEWAY } from './payment/payment-gateway.interface.js';
import { MockCashfreeService } from './payment/mock-cashfree.service.js';

@Module({
  imports: [AuthModule, CouponsModule, EmailModule, InvoicesModule],
  controllers: [OrdersController],
  providers: [OrdersService, { provide: PAYMENT_GATEWAY, useClass: MockCashfreeService }],
})
export class OrdersModule {}
