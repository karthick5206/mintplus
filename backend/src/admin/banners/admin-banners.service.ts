import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { UpsertBannerDto } from './dto/upsert-banner.dto.js';

@Injectable()
export class AdminBannersService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.banner.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async create(dto: UpsertBannerDto) {
    const maxOrder = await this.prisma.banner.aggregate({ _max: { sortOrder: true } });
    return this.prisma.banner.create({
      data: { ...dto, sortOrder: dto.sortOrder ?? (maxOrder._max.sortOrder ?? -1) + 1 },
    });
  }

  async update(id: string, dto: Partial<UpsertBannerDto>) {
    await this.assertExists(id);
    return this.prisma.banner.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.assertExists(id);
    await this.prisma.banner.delete({ where: { id } });
    return { success: true };
  }

  /** Swaps sortOrder with the banner immediately before/after this one in the current ordering. */
  async move(id: string, direction: 'up' | 'down') {
    const banners = await this.prisma.banner.findMany({ orderBy: { sortOrder: 'asc' } });
    const index = banners.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new NotFoundException('Banner not found');
    }
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= banners.length) {
      return banners; // already at an end -- no-op
    }
    const current = banners[index];
    const swap = banners[swapIndex];
    await this.prisma.$transaction([
      this.prisma.banner.update({ where: { id: current.id }, data: { sortOrder: swap.sortOrder } }),
      this.prisma.banner.update({ where: { id: swap.id }, data: { sortOrder: current.sortOrder } }),
    ]);
    return this.list();
  }

  private async assertExists(id: string) {
    const banner = await this.prisma.banner.findUnique({ where: { id } });
    if (!banner) {
      throw new NotFoundException('Banner not found');
    }
    return banner;
  }
}
