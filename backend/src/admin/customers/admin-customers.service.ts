import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toPublicCustomer } from '../../common/customer.mapper.js';
import { toOrderResponse } from '../../orders/orders.mapper.js';

@Injectable()
export class AdminCustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(search: string | undefined, page = 1, limit = 50) {
    const where = search
      ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' as const } },
            { name: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.customer.count({ where }),
    ]);
    return { items: items.map(toPublicCustomer), page, limit, total };
  }

  async getOne(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: { orders: { include: { items: true }, orderBy: { createdAt: 'desc' } }, addresses: true },
    });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }
    return {
      ...toPublicCustomer(customer),
      addresses: customer.addresses,
      orders: customer.orders.map(toOrderResponse),
    };
  }

  async adjustRewards(id: string, delta: number) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }
    const updated = await this.prisma.customer.update({
      where: { id },
      data: { rewardPoints: { increment: delta } },
    });
    return toPublicCustomer(updated);
  }
}
