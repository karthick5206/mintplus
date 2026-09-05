import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminCouponsService } from './admin-coupons.service.js';
import { UpsertCouponDto } from './dto/upsert-coupon.dto.js';

@ApiTags('admin-coupons')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/coupons')
export class AdminCouponsController {
  constructor(private readonly adminCouponsService: AdminCouponsService) {}

  @Get()
  list() {
    return this.adminCouponsService.list();
  }

  @Post()
  create(@Body() dto: UpsertCouponDto) {
    return this.adminCouponsService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<UpsertCouponDto>) {
    return this.adminCouponsService.update(id, dto);
  }

  @Delete(':id')
  deactivate(@Param('id') id: string) {
    return this.adminCouponsService.deactivate(id);
  }
}
