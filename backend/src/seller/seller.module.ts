import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { EmailModule } from '../email/email.module.js';
import { AdminAuthModule } from '../admin/auth/admin-auth.module.js';
import { AdminProductsModule } from '../admin/products/admin-products.module.js';
import { AdminOrdersModule } from '../admin/orders/admin-orders.module.js';
import { SellerAuthController, SellerController } from './seller.controller.js';
import { SellerService } from './seller.service.js';
import { SellerJwtStrategy } from './seller-jwt.strategy.js';

/** The seller portal API (/api/seller/...): a vendor's own login, products and orders. */
@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ secret: config.getOrThrow<string>('ADMIN_JWT_SECRET') }),
    }),
    EmailModule,
    AdminAuthModule,
    AdminProductsModule,
    AdminOrdersModule,
  ],
  controllers: [SellerAuthController, SellerController],
  providers: [SellerService, SellerJwtStrategy],
})
export class SellerModule {}
