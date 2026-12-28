import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { VendorStatus } from '@prisma/client';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminVendorsService } from './admin-vendors.service.js';
import { UpsertVendorDto } from './dto/upsert-vendor.dto.js';
import { CreateSellerLoginDto, SetSellerPasswordDto } from './dto/seller-login.dto.js';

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

  /** Seller-portal logins for this vendor. */
  @Get(':id/logins')
  listLogins(@Param('id') id: string) {
    return this.adminVendorsService.listLogins(id);
  }

  @Post(':id/logins')
  createLogin(@Param('id') id: string, @Body() dto: CreateSellerLoginDto) {
    return this.adminVendorsService.createLogin(id, dto);
  }

  @Patch(':id/logins/:loginId/password')
  setLoginPassword(@Param('id') id: string, @Param('loginId') loginId: string, @Body() dto: SetSellerPasswordDto) {
    return this.adminVendorsService.setLoginPassword(id, loginId, dto.password);
  }

  @Delete(':id/logins/:loginId')
  deleteLogin(@Param('id') id: string, @Param('loginId') loginId: string) {
    return this.adminVendorsService.deleteLogin(id, loginId);
  }
}
