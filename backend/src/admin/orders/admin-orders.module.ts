import { Module } from '@nestjs/common';
import { AdminAuthModule } from '../auth/admin-auth.module.js';
import { EmailModule } from '../../email/email.module.js';
import { InvoicesModule } from '../../invoices/invoices.module.js';
import { PushModule } from '../../push/push.module.js';
import { AdminOrdersController } from './admin-orders.controller.js';
import { AdminOrdersService } from './admin-orders.service.js';

@Module({
  imports: [AdminAuthModule, EmailModule, InvoicesModule, PushModule],
  controllers: [AdminOrdersController],
  providers: [AdminOrdersService],
  exports: [AdminOrdersService],
})
export class AdminOrdersModule {}
