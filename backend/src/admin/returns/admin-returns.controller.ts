import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { ReturnStatus } from '@prisma/client';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminReturnsService } from './admin-returns.service.js';
import { CreateReturnDto } from './dto/create-return.dto.js';

@ApiTags('admin-returns')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/returns')
export class AdminReturnsController {
  constructor(private readonly adminReturnsService: AdminReturnsService) {}

  @Get()
  list(@Query('status') status?: ReturnStatus) {
    return this.adminReturnsService.list(status);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.adminReturnsService.getOne(id);
  }

  @Post()
  create(@Body() dto: CreateReturnDto) {
    return this.adminReturnsService.create(dto);
  }

  @Post(':id/approve')
  approve(@Param('id') id: string) {
    return this.adminReturnsService.approve(id);
  }

  @Post(':id/reject')
  reject(@Param('id') id: string) {
    return this.adminReturnsService.reject(id);
  }

  @Post(':id/complete')
  complete(@Param('id') id: string) {
    return this.adminReturnsService.complete(id);
  }
}
