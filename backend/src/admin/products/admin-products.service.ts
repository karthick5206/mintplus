import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toAdminProductResponse } from './admin-products.mapper.js';
import type { UpsertProductDto } from './dto/upsert-product.dto.js';

@Injectable()
export class AdminProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(page = 1, limit = 50) {
    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.product.count(),
    ]);
    return { items: items.map(toAdminProductResponse), page, limit, total };
  }

  async create(dto: UpsertProductDto) {
    const vendor = await this.prisma.vendor.findFirst();
    if (!vendor) {
      throw new BadRequestException('No vendor configured');
    }
    const product = await this.prisma.product.create({
      data: { ...dto, vendorId: vendor.id, imageUrls: dto.imageUrls ?? [] },
    });
    return toAdminProductResponse(product);
  }

  async update(id: string, dto: Partial<UpsertProductDto>) {
    await this.assertExists(id);
    const product = await this.prisma.product.update({ where: { id }, data: dto });
    return toAdminProductResponse(product);
  }

  async deactivate(id: string) {
    await this.assertExists(id);
    await this.prisma.product.update({ where: { id }, data: { isActive: false } });
    return { success: true };
  }

  private async assertExists(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }
}
