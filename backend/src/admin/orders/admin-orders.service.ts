import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { OrderStatus, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toOrderResponse } from '../../orders/orders.mapper.js';
import { toNumber } from '../../common/decimal.mapper.js';
import { EmailService } from '../../email/email.service.js';
import type { OrderItemQuantityDto } from './dto/update-order-items.dto.js';

const LOCKED_STATUSES: OrderStatus[] = ['DELIVERED', 'CANCELLED'];

@Injectable()
export class AdminOrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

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
      items: orders.map((order) => this.toDetailResponse(order)),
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
    return this.toDetailResponse(order);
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

    if (orderStatus) {
      await this.emailService.notifyOrderStatusChanged(updated.customer.email, updated.id, orderStatus);
    }

    return this.toDetailResponse(updated);
  }

  async cancel(id: string, reason: string) {
    const existing = await this.prisma.order.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Order not found');
    }
    if (existing.orderStatus === 'CANCELLED') {
      throw new BadRequestException('Order is already cancelled');
    }
    if (existing.orderStatus === 'DELIVERED') {
      throw new BadRequestException('A delivered order cannot be cancelled');
    }
    const updated = await this.prisma.order.update({
      where: { id },
      data: { orderStatus: 'CANCELLED', cancelReason: reason, cancelledAt: new Date() },
      include: { items: true, customer: true, address: true },
    });

    await this.emailService.notifyOrderCancelled(updated.customer.email, updated.id, reason);

    return this.toDetailResponse(updated);
  }

  async setNote(id: string, note: string) {
    await this.assertExists(id);
    const updated = await this.prisma.order.update({
      where: { id },
      data: { adminNote: note },
      include: { items: true, customer: true, address: true },
    });
    return this.toDetailResponse(updated);
  }

  async updateAddress(id: string, addressId: string) {
    const existing = await this.assertExists(id);
    this.assertEditable(existing.orderStatus);
    const address = await this.prisma.address.findFirst({
      where: { id: addressId, customerId: existing.customerId },
    });
    if (!address) {
      throw new BadRequestException('Address does not belong to this order\'s customer');
    }
    const updated = await this.prisma.order.update({
      where: { id },
      data: { addressId },
      include: { items: true, customer: true, address: true },
    });
    return this.toDetailResponse(updated);
  }

  /** Edits item quantities (0 removes a line) and recomputes order totals from the item snapshots. */
  async updateItems(id: string, itemUpdates: OrderItemQuantityDto[]) {
    const existing = await this.prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!existing) {
      throw new NotFoundException('Order not found');
    }
    this.assertEditable(existing.orderStatus);

    const itemsById = new Map(existing.items.map((item) => [item.id, item]));
    for (const update of itemUpdates) {
      if (!itemsById.has(update.itemId)) {
        throw new BadRequestException(`Item ${update.itemId} does not belong to this order`);
      }
    }

    const updatesById = new Map(itemUpdates.map((u) => [u.itemId, u.quantity]));
    const toDelete = existing.items.filter((item) => updatesById.get(item.id) === 0);
    const remaining = existing.items.filter((item) => updatesById.get(item.id) !== 0);
    if (remaining.length === 0) {
      throw new BadRequestException('An order must have at least one item; cancel it instead');
    }

    let subtotal = 0;
    let gstTotal = 0;
    let deliveryTotal = 0;
    for (const item of remaining) {
      const quantity = updatesById.get(item.id) ?? item.quantity;
      const lineAmount = toNumber(item.price) * quantity;
      const taxRate = toNumber(item.cgst) + toNumber(item.sgst) + toNumber(item.igst);
      subtotal += lineAmount;
      gstTotal += (lineAmount * taxRate) / 100;
      deliveryTotal += toNumber(item.deliveryCost) * quantity;
    }

    const couponAmount = toNumber(existing.couponAmount);
    const orderAmount = Math.max(
      0,
      subtotal + (existing.showGst ? gstTotal : 0) + (existing.showDelivery ? deliveryTotal : 0) - couponAmount,
    );

    await this.prisma.$transaction([
      ...toDelete.map((item) => this.prisma.orderItem.delete({ where: { id: item.id } })),
      ...remaining
        .filter((item) => updatesById.has(item.id) && updatesById.get(item.id) !== item.quantity)
        .map((item) =>
          this.prisma.orderItem.update({ where: { id: item.id }, data: { quantity: updatesById.get(item.id)! } }),
        ),
      this.prisma.order.update({ where: { id }, data: { orderAmount, gstTotal, deliveryTotal } }),
    ]);

    const updated = await this.prisma.order.findUniqueOrThrow({
      where: { id },
      include: { items: true, customer: true, address: true },
    });
    return this.toDetailResponse(updated);
  }

  private assertEditable(status: OrderStatus) {
    if (LOCKED_STATUSES.includes(status)) {
      throw new BadRequestException(`An order that is ${status.toLowerCase()} can no longer be edited`);
    }
  }

  private async assertExists(id: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  private toDetailResponse(
    order: Parameters<typeof toOrderResponse>[0] & {
      customer: { id: string; name: string | null; email: string };
      address: unknown;
      adminNote: string | null;
    },
  ) {
    return {
      ...toOrderResponse(order),
      adminNote: order.adminNote,
      customer: { id: order.customer.id, name: order.customer.name, email: order.customer.email },
      address: order.address,
    };
  }
}
