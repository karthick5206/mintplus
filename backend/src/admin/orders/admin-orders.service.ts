import { Injectable, NotFoundException } from '@nestjs/common';
import type { OrderStatus, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toOrderResponse } from '../../orders/orders.mapper.js';

@Injectable()
export class AdminOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(status: OrderStatus | undefined, page = 1, limit = 20) {
    const where = status ? { orderStatus: status } : {};
    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: { items: true, customer: true, address: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      items: orders.map((order) => ({
        ...toOrderResponse(order),
        customer: { id: order.customer.id, name: order.customer.name, email: order.customer.email },
        address: order.address,
      })),
      page,
      limit,
      total,
    };
  }

  async getOne(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: true, customer: true, address: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return {
      ...toOrderResponse(order),
      customer: { id: order.customer.id, name: order.customer.name, email: order.customer.email },
      address: order.address,
    };
  }

  async updateStatus(id: string, paymentStatus?: PaymentStatus, orderStatus?: OrderStatus) {
    const existing = await this.prisma.order.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Order not found');
    }
    const updated = await this.prisma.order.update({
      where: { id },
      data: { paymentStatus, orderStatus },
      include: { items: true, customer: true, address: true },
    });
    return {
      ...toOrderResponse(updated),
      customer: { id: updated.customer.id, name: updated.customer.name, email: updated.customer.email },
      address: updated.address,
    };
  }
}
