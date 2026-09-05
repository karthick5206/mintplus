import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpsertAddressDto } from './dto/upsert-address.dto.js';

@Injectable()
export class AddressService {
  constructor(private readonly prisma: PrismaService) {}

  list(customerId: string) {
    return this.prisma.address.findMany({
      where: { customerId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async create(customerId: string, dto: UpsertAddressDto) {
    if (dto.isDefault) {
      await this.prisma.address.updateMany({ where: { customerId }, data: { isDefault: false } });
    }
    return this.prisma.address.create({ data: { ...dto, customerId } });
  }

  async update(customerId: string, id: string, dto: UpsertAddressDto) {
    await this.assertOwnership(customerId, id);
    if (dto.isDefault) {
      await this.prisma.address.updateMany({ where: { customerId }, data: { isDefault: false } });
    }
    return this.prisma.address.update({ where: { id }, data: dto });
  }

  async remove(customerId: string, id: string) {
    await this.assertOwnership(customerId, id);
    await this.prisma.address.delete({ where: { id } });
    return { success: true };
  }

  private async assertOwnership(customerId: string, id: string) {
    const address = await this.prisma.address.findFirst({ where: { id, customerId } });
    if (!address) {
      throw new NotFoundException('Address not found');
    }
    return address;
  }
}
