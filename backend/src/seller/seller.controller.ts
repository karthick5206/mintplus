import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { OrderStatus } from '@prisma/client';
import { memoryStorage } from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { optimizeImageBuffer } from '../common/image-optimize.util.js';
import { imageFileFilter, MAX_IMAGE_FILE_SIZE } from '../common/upload.util.js';
import { AdjustStockDto } from '../admin/products/dto/adjust-stock.dto.js';
import { SellerService } from './seller.service.js';
import { CurrentSeller, SellerJwtAuthGuard } from './seller-jwt.guard.js';
import type { SellerUser } from './seller-jwt.strategy.js';
import { SellerForgotPasswordDto, SellerLoginDto, SellerResetPasswordDto } from './dto/seller-auth.dto.js';
import { SellerOrderStatusDto, SellerProductDto, SellerUpdateProductDto } from './dto/seller-product.dto.js';
import { DeliveryRuleDto } from '../common/delivery-rule.dto.js';
import { SellerChangePasswordDto, SellerShopDto } from './dto/seller-account.dto.js';

const UPLOAD_DIR = './uploads/products';

@ApiTags('seller-auth')
@Controller('seller/auth')
export class SellerAuthController {
  constructor(private readonly seller: SellerService) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: SellerLoginDto) {
    return this.seller.login(dto.email, dto.password);
  }

  @Post('forgot-password')
  @HttpCode(200)
  async forgotPassword(@Body() dto: SellerForgotPasswordDto) {
    await this.seller.forgotPassword(dto.email);
    return { message: 'If that email is registered, a reset link has been sent.' };
  }

  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(@Body() dto: SellerResetPasswordDto) {
    await this.seller.resetPassword(dto.sellerId, dto.token, dto.newPassword);
    return { message: 'Password has been reset. You can now sign in.' };
  }

  @ApiBearerAuth()
  @UseGuards(SellerJwtAuthGuard)
  @Get('me')
  me(@CurrentSeller() user: SellerUser) {
    return this.seller.me(user);
  }
}

@ApiTags('seller')
@ApiBearerAuth()
@UseGuards(SellerJwtAuthGuard)
@Controller('seller')
export class SellerController {
  constructor(private readonly seller: SellerService) {}

  /** The seller's own delivery charges (one charge per order, free above a limit inside Tamil
   * Nadu, a courier charge outside it). */
  /** The seller's own public shop page: logo, tagline, about, Instagram, WhatsApp. */
  @Patch('shop')
  updateShop(@CurrentSeller() user: SellerUser, @Body() dto: SellerShopDto) {
    return this.seller.updateShop(user, dto);
  }

  @Post('change-password')
  @HttpCode(204)
  changePassword(@CurrentSeller() user: SellerUser, @Body() dto: SellerChangePasswordDto) {
    return this.seller.changePassword(user, dto.currentPassword, dto.newPassword);
  }

  @Patch('delivery-rule')
  updateDeliveryRule(@CurrentSeller() user: SellerUser, @Body() dto: DeliveryRuleDto) {
    return this.seller.updateDeliveryRule(user, dto);
  }

  @Get('dashboard')
  dashboard(@CurrentSeller() user: SellerUser) {
    return this.seller.dashboard(user);
  }

  @Get('categories')
  categories() {
    return this.seller.categories();
  }

  @Get('products')
  listProducts(@CurrentSeller() user: SellerUser) {
    return this.seller.listProducts(user);
  }

  @Post('products')
  createProduct(@CurrentSeller() user: SellerUser, @Body() dto: SellerProductDto) {
    return this.seller.createProduct(user, dto);
  }

  @Patch('products/:id')
  updateProduct(@CurrentSeller() user: SellerUser, @Param('id') id: string, @Body() dto: SellerUpdateProductDto) {
    return this.seller.updateProduct(user, id, dto);
  }

  @Post('products/:id/adjust-stock')
  adjustStock(@CurrentSeller() user: SellerUser, @Param('id') id: string, @Body() dto: AdjustStockDto) {
    return this.seller.adjustStock(user, id, dto);
  }

  @Get('products/:id/stock-movements')
  stockMovements(@CurrentSeller() user: SellerUser, @Param('id') id: string) {
    return this.seller.stockMovements(user, id);
  }

  @Get('orders')
  listOrders(
    @CurrentSeller() user: SellerUser,
    @Query('status', new ParseEnumPipe(OrderStatus, { optional: true })) status?: OrderStatus,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 20,
  ) {
    return this.seller.listOrders(user, status, Math.max(1, page), Math.min(100, Math.max(1, limit)));
  }

  @Get('orders/:id')
  getOrder(@CurrentSeller() user: SellerUser, @Param('id') id: string) {
    return this.seller.getOrder(user, id);
  }

  @Patch('orders/:id/status')
  updateOrderStatus(@CurrentSeller() user: SellerUser, @Param('id') id: string, @Body() dto: SellerOrderStatusDto) {
    return this.seller.updateOrderStatus(user, id, dto.status as OrderStatus);
  }

  @Post('uploads/image')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', { storage: memoryStorage(), fileFilter: imageFileFilter, limits: { fileSize: MAX_IMAGE_FILE_SIZE } }),
  )
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file uploaded');
    await mkdir(UPLOAD_DIR, { recursive: true });
    const filename = `${randomUUID()}.webp`;
    await writeFile(`${UPLOAD_DIR}/${filename}`, await optimizeImageBuffer(file.buffer));
    return { url: `/uploads/products/${filename}` };
  }
}
