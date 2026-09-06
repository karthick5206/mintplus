import { Module } from '@nestjs/common';
import { AdminAuthModule } from '../auth/admin-auth.module.js';
import { AdminBannersController } from './admin-banners.controller.js';
import { AdminBannersService } from './admin-banners.service.js';

@Module({
  imports: [AdminAuthModule],
  controllers: [AdminBannersController],
  providers: [AdminBannersService],
})
export class AdminBannersModule {}
