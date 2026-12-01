import { Module } from '@nestjs/common';
import { AdminAuthModule } from '../auth/admin-auth.module.js';
import { AdminVendorsController } from './admin-vendors.controller.js';
import { AdminVendorsService } from './admin-vendors.service.js';

@Module({
  imports: [AdminAuthModule],
  controllers: [AdminVendorsController],
  providers: [AdminVendorsService],
  exports: [AdminVendorsService],
})
export class AdminVendorsModule {}
