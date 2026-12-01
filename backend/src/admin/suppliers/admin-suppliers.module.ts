import { Module } from '@nestjs/common';
import { AdminAuthModule } from '../auth/admin-auth.module.js';
import { AdminSuppliersController } from './admin-suppliers.controller.js';
import { AdminSuppliersService } from './admin-suppliers.service.js';

@Module({
  imports: [AdminAuthModule],
  controllers: [AdminSuppliersController],
  providers: [AdminSuppliersService],
})
export class AdminSuppliersModule {}
