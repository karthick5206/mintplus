import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Customer } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentCustomer } from '../auth/decorators/current-customer.decorator.js';
import { InvoiceService } from '../invoices/invoice.service.js';
import { OrdersService } from './orders.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { PreviewOrderDto } from './dto/preview-order.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly invoiceService: InvoiceService,
  ) {}

  @Post()
  create(@CurrentCustomer() customer: Customer, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(customer, dto);
  }

  /** Same totals math as create(), without persisting anything -- lets checkout show the
   * customer exactly what they'll be charged, coupon and all, before they place the order. */
  @Post('preview')
  preview(@CurrentCustomer() customer: Customer, @Body() dto: PreviewOrderDto) {
    return this.ordersService.preview(customer, dto);
  }

  @Get()
  list(@CurrentCustomer() customer: Customer) {
    return this.ordersService.list(customer.id);
  }

  @Get(':id')
  getOne(@CurrentCustomer() customer: Customer, @Param('id') id: string) {
    return this.ordersService.getOne(customer.id, id);
  }

  @Get(':id/invoice-link')
  async getInvoiceLink(@CurrentCustomer() customer: Customer, @Param('id') id: string) {
    await this.ordersService.getOne(customer.id, id); // enforces ownership before minting a link
    return { url: this.invoiceService.mintLink(id) };
  }

  /** Regenerates the UPI QR/link for an already-placed UPI order -- lets the app re-show it (app
   * restart, tab reload) without re-placing the order, since it's fully derived from the order's
   * id and amount. */
  @Get(':id/upi-payment')
  async getUpiPayment(@CurrentCustomer() customer: Customer, @Param('id') id: string) {
    const order = await this.ordersService.getOne(customer.id, id);
    return this.ordersService.getUpiPaymentDetails(order.id, order.orderAmount);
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
