import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { VendorStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { UpsertVendorDto } from './dto/upsert-vendor.dto.js';

@Injectable()
export class AdminVendorsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.vendor.findMany({
      include: { _count: { select: { products: true, categories: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  getOne(id: string) {
    return this.assertExists(id);
  }

  /** Vendors are onboarded by our own team, not self-service -- created straight to APPROVED so
   * they're immediately assignable to products/categories, since the common case is the store
   * owner adding a vendor they already know and trust. */
  async create(dto: UpsertVendorDto) {
    if (dto.email) {
      const existing = await this.prisma.vendor.findUnique({ where: { email: dto.email } });
      if (existing) {
        throw new ConflictException('A vendor with this email already exists');
      }
    }
    return this.prisma.vendor.create({
      data: { ...dto, status: dto.status ?? VendorStatus.APPROVED },
    });
  }

  async update(id: string, dto: Partial<UpsertVendorDto>) {
    await this.assertExists(id);
    if (dto.email) {
      const existing = await this.prisma.vendor.findUnique({ where: { email: dto.email } });
      if (existing && existing.id !== id) {
        throw new ConflictException('A vendor with this email already exists');
      }
    }
    return this.prisma.vendor.update({ where: { id }, data: dto });
  }

  async setStatus(id: string, status: VendorStatus) {
    await this.assertExists(id);
    return this.prisma.vendor.update({ where: { id }, data: { status } });
  }

  private async assertExists(id: string) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }
    return vendor;
  }
}
