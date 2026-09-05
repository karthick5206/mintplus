import { Body, Controller, Get, Param, ParseIntPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard.js';
import { AdminCustomersService } from './admin-customers.service.js';
import { AdjustRewardsDto } from './dto/adjust-rewards.dto.js';

@ApiTags('admin-customers')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard)
@Controller('admin/customers')
export class AdminCustomersController {
  constructor(private readonly adminCustomersService: AdminCustomersService) {}

  @Get()
  list(
    @Query('search') search?: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 50,
  ) {
    return this.adminCustomersService.list(search, page, limit);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.adminCustomersService.getOne(id);
  }

  @Patch(':id/rewards')
  adjustRewards(@Param('id') id: string, @Body() dto: AdjustRewardsDto) {
    return this.adminCustomersService.adjustRewards(id, dto.delta);
  }
}
