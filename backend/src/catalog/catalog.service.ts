import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { toCategoryResponse, toProductResponse } from './catalog.mapper.js';
import type { ListProductsQuery } from './dto/list-products.query.js';

const VENDOR_PUBLIC_SELECT = {
  id: true,
  name: true,
  slug: true,
  logoUrl: true,
  tagline: true,
  about: true,
  instagram: true,
  whatsapp: true,
  _count: { select: { products: { where: { isActive: true } } } },
} as const;

function toVendorResponse(v: {
  id: string;
  name: string;
  slug: string | null;
  logoUrl: string | null;
  tagline: string | null;
  about: string | null;
  instagram: string | null;
  whatsapp: string | null;
  _count: { products: number };
}) {
  const { _count, ...rest } = v;
  return { ...rest, productCount: _count.products };
}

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
      vendorId: query.vendorId,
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

  /** Public seller list for the "Shop by seller" row: approved vendors with a shop slug, most
   * products first. Contact details are limited to what the seller chose to show publicly. */
  async listVendors() {
    const vendors = await this.prisma.vendor.findMany({
      where: { status: 'APPROVED', slug: { not: null } },
      select: VENDOR_PUBLIC_SELECT,
    });
    return vendors
      .map(toVendorResponse)
      .sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name));
  }

  async getVendor(slug: string) {
    const vendor = await this.prisma.vendor.findFirst({
      where: { status: 'APPROVED', slug },
      select: VENDOR_PUBLIC_SELECT,
    });
    if (!vendor) {
      throw new NotFoundException('Seller not found');
    }
    return toVendorResponse(vendor);
  }

  listBanners() {
    return this.prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }
}
