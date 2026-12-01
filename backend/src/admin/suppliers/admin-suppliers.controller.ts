import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminSuppliersService } from './admin-suppliers.service.js';
import { UpsertSupplierDto } from './dto/upsert-supplier.dto.js';

@ApiTags('admin-suppliers')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/suppliers')
export class AdminSuppliersController {
  constructor(private readonly adminSuppliersService: AdminSuppliersService) {}

  @Get()
  list() {
    return this.adminSuppliersService.list();
  }

  @Post()
  create(@Body() dto: UpsertSupplierDto) {
    return this.adminSuppliersService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<UpsertSupplierDto>) {
    return this.adminSuppliersService.update(id, dto);
  }

  @Delete(':id')
  deactivate(@Param('id') id: string) {
    return this.adminSuppliersService.deactivate(id);
  }
}
