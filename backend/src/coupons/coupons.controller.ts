import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Customer } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentCustomer } from '../auth/decorators/current-customer.decorator.js';
import { CouponsService } from './coupons.service.js';
import { CheckCouponDto } from './dto/check-coupon.dto.js';
import { SuggestCouponsQuery } from './dto/suggest-coupons.query.js';

@ApiTags('coupons')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Post('check')
  check(@CurrentCustomer() customer: Customer, @Body() dto: CheckCouponDto) {
    return this.couponsService.check(dto.code, customer.id, dto.orderAmount);
  }

  @Get('suggestions')
  suggestions(@CurrentCustomer() customer: Customer, @Query() query: SuggestCouponsQuery) {
    return this.couponsService.suggestions(customer.id, query.orderAmount);
  }
}
