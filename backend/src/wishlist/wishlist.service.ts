import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PRODUCT_VENDOR_INCLUDE, toProductResponse } from '../catalog/catalog.mapper.js';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async list(customerId: string) {
    const items = await this.prisma.wishlistItem.findMany({
      where: { customerId },
      include: { product: { include: PRODUCT_VENDOR_INCLUDE } },
      orderBy: { createdAt: 'desc' },
    });
    return items.map((item) => toProductResponse(item.product));
  }

  async add(customerId: string, productId: string) {
    await this.prisma.wishlistItem.upsert({
      where: { customerId_productId: { customerId, productId } },
      update: {},
      create: { customerId, productId },
    });
    return { success: true };
  }

  async remove(customerId: string, productId: string) {
    await this.prisma.wishlistItem.deleteMany({ where: { customerId, productId } });
    return { success: true };
  }
}
