import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminBannersService } from './admin-banners.service.js';
import { UpsertBannerDto } from './dto/upsert-banner.dto.js';

@ApiTags('admin-banners')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/banners')
export class AdminBannersController {
  constructor(private readonly adminBannersService: AdminBannersService) {}

  @Get()
  list() {
    return this.adminBannersService.list();
  }

  @Post()
  create(@Body() dto: UpsertBannerDto) {
    return this.adminBannersService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<UpsertBannerDto>) {
    return this.adminBannersService.update(id, dto);
  }

  @Patch(':id/move/:direction')
  move(@Param('id') id: string, @Param('direction') direction: 'up' | 'down') {
    return this.adminBannersService.move(id, direction);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.adminBannersService.remove(id);
  }
}
