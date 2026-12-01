import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { VendorStatus } from '@prisma/client';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminVendorsService } from './admin-vendors.service.js';
import { UpsertVendorDto } from './dto/upsert-vendor.dto.js';

@ApiTags('admin-vendors')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/vendors')
export class AdminVendorsController {
  constructor(private readonly adminVendorsService: AdminVendorsService) {}

  @Get()
  list() {
    return this.adminVendorsService.list();
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.adminVendorsService.getOne(id);
  }

  @Post()
  create(@Body() dto: UpsertVendorDto) {
    return this.adminVendorsService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<UpsertVendorDto>) {
    return this.adminVendorsService.update(id, dto);
  }

  @Post(':id/approve')
  approve(@Param('id') id: string) {
    return this.adminVendorsService.setStatus(id, VendorStatus.APPROVED);
  }

  @Post(':id/suspend')
  suspend(@Param('id') id: string) {
    return this.adminVendorsService.setStatus(id, VendorStatus.SUSPENDED);
  }
}
