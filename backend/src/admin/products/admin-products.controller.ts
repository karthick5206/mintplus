import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ProductApproval } from '@prisma/client';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminProductsService } from './admin-products.service.js';
import { UpsertProductDto } from './dto/upsert-product.dto.js';
import { AdjustStockDto } from './dto/adjust-stock.dto.js';
import { RejectProductDto } from './dto/reject-product.dto.js';

@ApiTags('admin-products')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly adminProductsService: AdminProductsService) {}

  @Get()
  list(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 50,
    @Query('approval', new ParseEnumPipe(ProductApproval, { optional: true })) approval?: ProductApproval,
  ) {
    return this.adminProductsService.list(page, limit, approval);
  }

  /** How many seller-submitted products are waiting for review (for the sidebar badge). */
  @Get('pending-count')
  pendingCount() {
    return this.adminProductsService.pendingCount();
  }

  @Post(':id/approve')
  approve(@Param('id') id: string) {
    return this.adminProductsService.approve(id);
  }

  @Post(':id/reject')
  reject(@Param('id') id: string, @Body() dto: RejectProductDto) {
    return this.adminProductsService.reject(id, dto.note);
  }

  @Post()
  create(@Body() dto: UpsertProductDto) {
    return this.adminProductsService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<UpsertProductDto>) {
    return this.adminProductsService.update(id, dto);
  }

  @Delete(':id')
  deactivate(@Param('id') id: string) {
    return this.adminProductsService.deactivate(id);
  }

  @Post(':id/adjust-stock')
  adjustStock(@Param('id') id: string, @Body() dto: AdjustStockDto) {
    return this.adminProductsService.adjustStock(id, dto);
  }

  @Get(':id/stock-movements')
  listStockMovements(@Param('id') id: string) {
    return this.adminProductsService.listStockMovements(id);
  }
}
