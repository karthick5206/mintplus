import { Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminReviewsService } from './admin-reviews.service.js';

@ApiTags('admin-reviews')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/reviews')
export class AdminReviewsController {
  constructor(private readonly adminReviewsService: AdminReviewsService) {}

  @Get()
  list(@Query('productId') productId?: string, @Query('hidden') hidden?: string) {
    return this.adminReviewsService.list(productId, hidden === undefined ? undefined : hidden === 'true');
  }

  @Post(':id/hide')
  hide(@Param('id') id: string) {
    return this.adminReviewsService.setHidden(id, true);
  }

  @Post(':id/unhide')
  unhide(@Param('id') id: string) {
    return this.adminReviewsService.setHidden(id, false);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.adminReviewsService.delete(id);
  }
}
