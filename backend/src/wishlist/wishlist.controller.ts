import { Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Customer } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentCustomer } from '../auth/decorators/current-customer.decorator.js';
import { WishlistService } from './wishlist.service.js';

@ApiTags('wishlist')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  list(@CurrentCustomer() customer: Customer) {
    return this.wishlistService.list(customer.id);
  }

  @Post(':productId')
  add(@CurrentCustomer() customer: Customer, @Param('productId') productId: string) {
    return this.wishlistService.add(customer.id, productId);
  }

  @Delete(':productId')
  remove(@CurrentCustomer() customer: Customer, @Param('productId') productId: string) {
    return this.wishlistService.remove(customer.id, productId);
  }
}
