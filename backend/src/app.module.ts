import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { AddressModule } from './addresses/address.module.js';
import { CouponsModule } from './coupons/coupons.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { AccountModule } from './account/account.module.js';
import { WishlistModule } from './wishlist/wishlist.module.js';
import { AdminAuthModule } from './admin/auth/admin-auth.module.js';
import { AdminOrdersModule } from './admin/orders/admin-orders.module.js';
import { AdminProductsModule } from './admin/products/admin-products.module.js';
import { AdminCategoriesModule } from './admin/categories/admin-categories.module.js';
import { AdminCustomersModule } from './admin/customers/admin-customers.module.js';
import { AdminCouponsModule } from './admin/coupons/admin-coupons.module.js';
import { AdminUploadsModule } from './admin/uploads/admin-uploads.module.js';
import { AdminDashboardModule } from './admin/dashboard/admin-dashboard.module.js';
import { AdminBannersModule } from './admin/banners/admin-banners.module.js';
import { InvoicesModule } from './invoices/invoices.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    CatalogModule,
    AddressModule,
    CouponsModule,
    OrdersModule,
    SettingsModule,
    AccountModule,
    WishlistModule,
    AdminAuthModule,
    AdminOrdersModule,
    AdminProductsModule,
    AdminCategoriesModule,
    AdminCustomersModule,
    AdminCouponsModule,
    AdminUploadsModule,
    AdminDashboardModule,
    AdminBannersModule,
    InvoicesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
