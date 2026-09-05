import { Module } from '@nestjs/common';
import { AdminAuthModule } from '../auth/admin-auth.module.js';
import { AdminUploadsController } from './admin-uploads.controller.js';

@Module({
  imports: [AdminAuthModule],
  controllers: [AdminUploadsController],
})
export class AdminUploadsModule {}
