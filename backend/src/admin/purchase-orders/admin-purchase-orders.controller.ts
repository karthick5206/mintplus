import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminPurchaseOrdersService } from './admin-purchase-orders.service.js';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto.js';
import { UpdatePurchaseOrderStatusDto } from './dto/update-purchase-order-status.dto.js';
import { ReceivePurchaseOrderDto } from './dto/receive-purchase-order.dto.js';

@ApiTags('admin-purchase-orders')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/purchase-orders')
export class AdminPurchaseOrdersController {
  constructor(private readonly adminPurchaseOrdersService: AdminPurchaseOrdersService) {}

  @Get()
  list(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 20,
  ) {
    return this.adminPurchaseOrdersService.list(page, limit);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.adminPurchaseOrdersService.getOne(id);
  }

  @Post()
  create(@Body() dto: CreatePurchaseOrderDto) {
    return this.adminPurchaseOrdersService.create(dto);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdatePurchaseOrderStatusDto) {
    return this.adminPurchaseOrdersService.updateStatus(id, dto.status);
  }

  @Post(':id/receive')
  receive(@Param('id') id: string, @Body() dto: ReceivePurchaseOrderDto) {
    return this.adminPurchaseOrdersService.receive(id, dto.lines);
  }
}
