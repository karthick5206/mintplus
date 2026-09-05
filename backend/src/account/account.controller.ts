import { Body, Controller, Delete, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Customer } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentCustomer } from '../auth/decorators/current-customer.decorator.js';
import { AccountService } from './account.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

@ApiTags('account')
@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Get('menus')
  listMenus() {
    return this.accountService.listMenus();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentCustomer() customer: Customer) {
    return this.accountService.me(customer);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  updateProfile(@CurrentCustomer() customer: Customer, @Body() dto: UpdateProfileDto) {
    return this.accountService.updateProfile(customer.id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('rewards')
  rewards(@CurrentCustomer() customer: Customer) {
    return this.accountService.rewards(customer);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('me')
  deleteAccount(@CurrentCustomer() customer: Customer) {
    return this.accountService.deleteAccount(customer.id);
  }
}
