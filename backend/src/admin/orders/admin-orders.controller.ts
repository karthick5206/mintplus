import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { OrderStatus } from '@prisma/client';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { InvoiceService } from '../../invoices/invoice.service.js';
import { CreditNoteService } from '../../invoices/credit-note.service.js';
import { AdminOrdersService } from './admin-orders.service.js';
import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto.js';
import { UpdateVendorOrderStatusDto } from './dto/update-vendor-order-status.dto.js';
import { CancelOrderDto } from './dto/cancel-order.dto.js';
import { UpdateOrderItemsDto } from './dto/update-order-items.dto.js';
import { UpdateOrderAddressDto } from './dto/update-order-address.dto.js';
import { SetOrderNoteDto } from './dto/set-order-note.dto.js';
import { CreateCreditNoteDto } from './dto/create-credit-note.dto.js';
import { RecordRefundDto } from './dto/record-refund.dto.js';

@ApiTags('admin-orders')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(
    private readonly adminOrdersService: AdminOrdersService,
    private readonly invoiceService: InvoiceService,
    private readonly creditNoteService: CreditNoteService,
  ) {}

  @Get()
  list(
    @Query('status') status?: OrderStatus,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 20,
  ) {
    return this.adminOrdersService.list(status, page, limit);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.adminOrdersService.getOne(id);
  }

  @Get(':id/invoice-link')
  async getInvoiceLink(@Param('id') id: string) {
    await this.adminOrdersService.getOne(id); // 404s if the order doesn't exist
    return { url: this.invoiceService.mintLink(id) };
  }

  @Patch(':id/payment-status')
  updatePaymentStatus(@Param('id') id: string, @Body() dto: UpdatePaymentStatusDto) {
    return this.adminOrdersService.updatePaymentStatus(id, dto.paymentStatus);
  }

  /** Fulfillment status is set per vendor -- one vendor shipping doesn't have to wait on another.
   * The parent order's overall status is a derived rollup, recomputed after this. */
  @Patch(':id/vendor-orders/:vendorOrderId/status')
  updateVendorOrderStatus(
    @Param('id') id: string,
    @Param('vendorOrderId') vendorOrderId: string,
    @Body() dto: UpdateVendorOrderStatusDto,
  ) {
    return this.adminOrdersService.updateVendorOrderStatus(id, vendorOrderId, dto.orderStatus);
  }

  @Post(':id/vendor-orders/:vendorOrderId/cancel')
  cancelVendorOrder(
    @Param('id') id: string,
    @Param('vendorOrderId') vendorOrderId: string,
    @Body() dto: CancelOrderDto,
  ) {
    return this.adminOrdersService.cancelVendorOrder(id, vendorOrderId, dto.reason);
  }

  /** Records the refund for a cancelled part of an online-paid order and emails the customer. */
  @Post(':id/vendor-orders/:vendorOrderId/refund')
  recordRefund(
    @Param('id') id: string,
    @Param('vendorOrderId') vendorOrderId: string,
    @Body() dto: RecordRefundDto,
  ) {
    return this.adminOrdersService.recordRefund(id, vendorOrderId, dto.amount, dto.note);
  }

  @Post(':id/cancel')
  cancel(@Param('id') id: string, @Body() dto: CancelOrderDto) {
    return this.adminOrdersService.cancel(id, dto.reason);
  }

  @Patch(':id/items')
  updateItems(@Param('id') id: string, @Body() dto: UpdateOrderItemsDto) {
    return this.adminOrdersService.updateItems(id, dto.items);
  }

  @Patch(':id/address')
  updateAddress(@Param('id') id: string, @Body() dto: UpdateOrderAddressDto) {
    return this.adminOrdersService.updateAddress(id, dto.addressId);
  }

  @Patch(':id/note')
  setNote(@Param('id') id: string, @Body() dto: SetOrderNoteDto) {
    return this.adminOrdersService.setNote(id, dto.note);
  }

  @Get(':id/credit-notes')
  async listCreditNotes(@Param('id') id: string) {
    await this.adminOrdersService.getOne(id); // 404s if the order doesn't exist
    return this.creditNoteService.listForOrder(id);
  }

  @Post(':id/credit-notes')
  createCreditNote(@Param('id') id: string, @Body() dto: CreateCreditNoteDto) {
    return this.creditNoteService.create(id, dto);
  }

  @Get(':id/credit-notes/:creditNoteId/link')
  async getCreditNoteLink(@Param('id') id: string, @Param('creditNoteId') creditNoteId: string) {
    await this.adminOrdersService.getOne(id); // 404s if the order doesn't exist
    return { url: this.creditNoteService.mintLink(creditNoteId) };
  }
}
