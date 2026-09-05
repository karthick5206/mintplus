import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Customer } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentCustomer } from '../auth/decorators/current-customer.decorator.js';
import { OrdersService } from './orders.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  create(@CurrentCustomer() customer: Customer, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(customer, dto);
  }

  @Get()
  list(@CurrentCustomer() customer: Customer) {
    return this.ordersService.list(customer.id);
  }

  @Get(':id')
  getOne(@CurrentCustomer() customer: Customer, @Param('id') id: string) {
    return this.ordersService.getOne(customer.id, id);
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentCustomer() customer: Customer,
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(customer, id, dto);
  }
}
