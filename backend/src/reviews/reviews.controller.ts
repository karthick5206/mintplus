import { Body, Controller, Delete, Get, Param, ParseIntPipe, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Customer } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentCustomer } from '../auth/decorators/current-customer.decorator.js';
import { ReviewsService } from './reviews.service.js';
import { UpsertReviewDto } from './dto/upsert-review.dto.js';

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get(':productId')
  listForProduct(
    @Param('productId') productId: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 20,
  ) {
    return this.reviewsService.listForProduct(productId, page, limit);
  }

  @Get(':productId/mine')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  getMine(@CurrentCustomer() customer: Customer, @Param('productId') productId: string) {
    return this.reviewsService.getMine(customer, productId);
  }

  @Put(':productId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  upsert(
    @CurrentCustomer() customer: Customer,
    @Param('productId') productId: string,
    @Body() dto: UpsertReviewDto,
  ) {
    return this.reviewsService.upsert(customer, productId, dto);
  }

  @Delete(':productId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  delete(@CurrentCustomer() customer: Customer, @Param('productId') productId: string) {
    return this.reviewsService.delete(customer, productId);
  }
}
