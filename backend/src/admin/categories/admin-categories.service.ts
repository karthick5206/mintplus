import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { UpsertCategoryDto } from './dto/upsert-category.dto.js';

@Injectable()
export class AdminCategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.category.findMany({
      include: { _count: { select: { products: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async create(dto: UpsertCategoryDto) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id: dto.vendorId } });
    if (!vendor) {
      throw new BadRequestException('Vendor not found');
    }
    return this.prisma.category.create({ data: dto });
  }

  async update(id: string, dto: Partial<UpsertCategoryDto>) {
    await this.assertExists(id);
    return this.prisma.category.update({ where: { id }, data: dto });
  }

  async deactivate(id: string) {
    await this.assertExists(id);
    await this.prisma.category.update({ where: { id }, data: { isActive: false } });
    return { success: true };
  }

  private async assertExists(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }
}
