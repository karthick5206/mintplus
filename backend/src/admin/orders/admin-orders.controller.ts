import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { OrderStatus } from '@prisma/client';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminOrdersService } from './admin-orders.service.js';
import { AdminUpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { CancelOrderDto } from './dto/cancel-order.dto.js';
import { UpdateOrderItemsDto } from './dto/update-order-items.dto.js';
import { UpdateOrderAddressDto } from './dto/update-order-address.dto.js';
import { SetOrderNoteDto } from './dto/set-order-note.dto.js';

@ApiTags('admin-orders')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly adminOrdersService: AdminOrdersService) {}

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

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: AdminUpdateOrderStatusDto) {
    return this.adminOrdersService.updateStatus(id, dto.paymentStatus, dto.orderStatus);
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
}
