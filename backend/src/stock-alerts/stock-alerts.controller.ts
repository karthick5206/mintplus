import { Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Customer } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentCustomer } from '../auth/decorators/current-customer.decorator.js';
import { StockAlertsService } from './stock-alerts.service.js';

@ApiTags('stock-alerts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('stock-alerts')
export class StockAlertsController {
  constructor(private readonly stockAlertsService: StockAlertsService) {}

  @Get(':productId/mine')
  mine(@CurrentCustomer() customer: Customer, @Param('productId') productId: string) {
    return this.stockAlertsService.mine(customer.id, productId);
  }

  @Post(':productId')
  subscribe(@CurrentCustomer() customer: Customer, @Param('productId') productId: string) {
    return this.stockAlertsService.subscribe(customer.id, productId);
  }

  @Delete(':productId')
  unsubscribe(@CurrentCustomer() customer: Customer, @Param('productId') productId: string) {
    return this.stockAlertsService.unsubscribe(customer.id, productId);
  }
}
