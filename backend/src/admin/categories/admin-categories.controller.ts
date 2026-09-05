import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminCategoriesService } from './admin-categories.service.js';
import { UpsertCategoryDto } from './dto/upsert-category.dto.js';

@ApiTags('admin-categories')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/categories')
export class AdminCategoriesController {
  constructor(private readonly adminCategoriesService: AdminCategoriesService) {}

  @Get()
  list() {
    return this.adminCategoriesService.list();
  }

  @Post()
  create(@Body() dto: UpsertCategoryDto) {
    return this.adminCategoriesService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<UpsertCategoryDto>) {
    return this.adminCategoriesService.update(id, dto);
  }

  @Delete(':id')
  deactivate(@Param('id') id: string) {
    return this.adminCategoriesService.deactivate(id);
  }
}
