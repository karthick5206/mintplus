import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { UpsertSupplierDto } from './dto/upsert-supplier.dto.js';

@Injectable()
export class AdminSuppliersService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.supplier.findMany({ orderBy: { createdAt: 'desc' } });
  }

  create(dto: UpsertSupplierDto) {
    return this.prisma.supplier.create({ data: dto });
  }

  async update(id: string, dto: Partial<UpsertSupplierDto>) {
    await this.assertExists(id);
    return this.prisma.supplier.update({ where: { id }, data: dto });
  }

  async deactivate(id: string) {
    await this.assertExists(id);
    await this.prisma.supplier.update({ where: { id }, data: { isActive: false } });
    return { success: true };
  }

  private async assertExists(id: string) {
    const supplier = await this.prisma.supplier.findUnique({ where: { id } });
    if (!supplier) {
      throw new NotFoundException('Supplier not found');
    }
    return supplier;
  }
}
