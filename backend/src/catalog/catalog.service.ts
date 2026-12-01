import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { toCategoryResponse, toProductResponse } from './catalog.mapper.js';
import type { ListProductsQuery } from './dto/list-products.query.js';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listCategories() {
    const categories = await this.prisma.category.findMany({
      where: { isActive: true },
      include: { _count: { select: { products: { where: { isActive: true } } } } },
      orderBy: { name: 'asc' },
    });
    return categories.map(toCategoryResponse);
  }

  async listProducts(query: ListProductsQuery) {
    const where = {
      isActive: true,
      categoryId: query.categoryId,
      isTopSelling: query.topSelling ? true : undefined,
      name: query.search ? { contains: query.search, mode: 'insensitive' as const } : undefined,
    };

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: { vendor: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: items.map(toProductResponse),
      page: query.page,
      limit: query.limit,
      total,
    };
  }

  async getProduct(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, isActive: true },
      include: { vendor: { select: { name: true } } },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return toProductResponse(product);
  }

  listBanners() {
    return this.prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }
}
