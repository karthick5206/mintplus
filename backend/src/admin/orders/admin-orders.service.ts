import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { OrderStatus, PaymentMode, PaymentStatus, StockMovementReason, type Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toOrderResponse } from '../../orders/orders.mapper.js';
import { rollupOrderStatus } from '../../orders/vendor-order.util.js';
import { toNumber } from '../../common/decimal.mapper.js';
import { recordStockMovement, type StockMovementResult } from '../../common/stock.util.js';
import { EmailService } from '../../email/email.service.js';
import { PushService } from '../../push/push.service.js';
import type { OrderItemQuantityDto } from './dto/update-order-items.dto.js';
import { DELIVERY_RULE_SELECT, isInsideTamilNadu, ruleDeliveryCharge } from '../../orders/delivery-rule.util.js';

const LOCKED_STATUSES: OrderStatus[] = [OrderStatus.DELIVERED, OrderStatus.CANCELLED];

const FULL_INCLUDE = {
  items: true,
  customer: true,
  address: true,
  vendorOrders: { include: { items: true, vendor: { select: { id: true, name: true } } } },
} satisfies Prisma.OrderInclude;

type FullOrder = Prisma.OrderGetPayload<{ include: typeof FULL_INCLUDE }>;

@Injectable()
export class AdminOrdersService {
  private readonly logger = new Logger(AdminOrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly pushService: PushService,
  ) {}

  async list(status: OrderStatus | undefined, page = 1, limit = 20) {
    const where = status ? { orderStatus: status } : {};
    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: FULL_INCLUDE,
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
    const order = await this.prisma.order.findUnique({ where: { id }, include: FULL_INCLUDE });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return this.toDetailResponse(order);
  }

  /** Payment is one thing per order (a single checkout), so unlike fulfillment status this stays
   * at the Order level even once an order spans vendors. */
  async updatePaymentStatus(id: string, paymentStatus: PaymentStatus) {
    const before = await this.prisma.order.findUnique({ where: { id }, select: { paymentStatus: true, paymentMode: true, customerId: true } });
    if (!before) throw new NotFoundException('Order not found');
    const updated = await this.prisma.order.update({ where: { id }, data: { paymentStatus }, include: FULL_INCLUDE });
    // UPI payments are confirmed by hand: tell the customer and the sellers (ship / don't ship).
    if (
      before.paymentMode === PaymentMode.UPI &&
      before.paymentStatus !== paymentStatus &&
      (paymentStatus === PaymentStatus.SUCCESS || paymentStatus === PaymentStatus.FAILED)
    ) {
      this.emailService
        .notifyPaymentStatus(id, paymentStatus)
        .then((push) => push && this.pushService.sendToCustomer(before.customerId, { ...push, data: { orderId: id, type: 'ORDER_STATUS' } }))
        .catch((error) => this.logger.error(`Payment status emails failed for order ${id}: ${(error as Error).message}`));
    }
    return this.toDetailResponse(updated);
  }

  /** Advances one vendor's slice of the order. The parent Order.orderStatus is a derived rollup,
   * recomputed here rather than set directly. */
  async updateVendorOrderStatus(
    orderId: string,
    vendorOrderId: string,
    orderStatus: OrderStatus,
    changedBy: 'seller' | 'admin' = 'admin',
  ) {
    const vendorOrder = await this.assertVendorOrderBelongsToOrder(orderId, vendorOrderId);
    if (LOCKED_STATUSES.includes(vendorOrder.status)) {
      throw new BadRequestException(`This vendor's part of the order is already ${vendorOrder.status.toLowerCase()} and can no longer be changed`);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.vendorOrder.update({ where: { id: vendorOrderId }, data: { status: orderStatus } });
      await this.rollupOrderStatusInto(tx, orderId);
    });

    const updated = await this.prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { ...FULL_INCLUDE, customer: true },
    });
    const push = await this.emailService
      .notifyVendorOrderStatus(vendorOrderId, orderStatus, changedBy)
      .catch(() => null);
    if (push) {
      await this.pushService.sendToCustomer(updated.customer.id, { ...push, data: { orderId, type: 'ORDER_STATUS' } });
    }
    return this.toDetailResponse(updated);
  }

  /** Cancels one vendor's slice only -- the rest of the order (other vendors) is unaffected.
   * Restores that vendor's stock and rolls the parent Order status up from what remains active. */
  async cancelVendorOrder(orderId: string, vendorOrderId: string, reason: string) {
    const vendorOrder = await this.assertVendorOrderBelongsToOrder(orderId, vendorOrderId, { items: true });
    if (vendorOrder.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('This vendor order is already cancelled');
    }
    if (vendorOrder.status === OrderStatus.DELIVERED) {
      throw new BadRequestException('A delivered vendor order cannot be cancelled');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.vendorOrder.update({
        where: { id: vendorOrderId },
        data: { status: OrderStatus.CANCELLED, cancelReason: reason, cancelledAt: new Date() },
      });
      for (const item of (vendorOrder as typeof vendorOrder & { items: { productId: string; id: string; quantity: number }[] }).items) {
        await recordStockMovement(tx, {
          productId: item.productId,
          quantity: item.quantity,
          reason: StockMovementReason.ORDER_CANCELLED,
          referenceType: 'OrderItem',
          referenceId: item.id,
        });
      }
      await this.rollupOrderStatusInto(tx, orderId);
    });

    const updated = await this.prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { ...FULL_INCLUDE, customer: true },
    });
    const push = await this.emailService.notifyCancellation(orderId, [vendorOrderId], reason, 'admin').catch(() => null);
    if (push) {
      await this.pushService.sendToCustomer(updated.customer.id, { ...push, data: { orderId, type: 'ORDER_CANCELLED' } });
    }
    return this.toDetailResponse(updated);
  }

  /** Cancels the whole order -- every vendor slice that isn't already delivered/cancelled. For
   * today's overwhelmingly common single-vendor order this is the entire order, same as before. */
  async cancel(id: string, reason: string) {
    const existing = await this.prisma.order.findUnique({
      where: { id },
      include: { vendorOrders: { include: { items: true } }, customer: true },
    });
    if (!existing) {
      throw new NotFoundException('Order not found');
    }
    if (existing.orderStatus === OrderStatus.CANCELLED) {
      throw new BadRequestException('Order is already cancelled');
    }
    if (existing.orderStatus === OrderStatus.DELIVERED) {
      throw new BadRequestException('A delivered order cannot be cancelled');
    }

    const cancelIds: string[] = [];
    await this.prisma.$transaction(async (tx) => {
      for (const vendorOrder of existing.vendorOrders) {
        if (vendorOrder.status === OrderStatus.CANCELLED || vendorOrder.status === OrderStatus.DELIVERED) continue;
        cancelIds.push(vendorOrder.id);
        await tx.vendorOrder.update({
          where: { id: vendorOrder.id },
          data: { status: OrderStatus.CANCELLED, cancelReason: reason, cancelledAt: new Date() },
        });
        for (const item of vendorOrder.items) {
          await recordStockMovement(tx, {
            productId: item.productId,
            quantity: item.quantity,
            reason: StockMovementReason.ORDER_CANCELLED,
            referenceType: 'OrderItem',
            referenceId: item.id,
          });
        }
      }
      await tx.order.update({ where: { id }, data: { cancelReason: reason } });
      await this.rollupOrderStatusInto(tx, id);
    });

    const updated = await this.prisma.order.findUniqueOrThrow({ where: { id }, include: FULL_INCLUDE });
    const push = await this.emailService.notifyCancellation(id, cancelIds, reason, 'admin').catch(() => null);
    if (push) {
      await this.pushService.sendToCustomer(existing.customer.id, { ...push, data: { orderId: id, type: 'ORDER_CANCELLED' } });
    }
    return this.toDetailResponse(updated);
  }

  async setNote(id: string, note: string) {
    await this.assertExists(id);
    const updated = await this.prisma.order.update({ where: { id }, data: { adminNote: note }, include: FULL_INCLUDE });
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
    // A seller delivery rule depends on the address (inside/outside Tamil Nadu), so each active
    // rule seller's delivery charge is worked out again for the new address.
    const vendorOrders = await this.prisma.vendorOrder.findMany({
      where: { orderId: id, status: { notIn: [OrderStatus.CANCELLED, OrderStatus.DELIVERED] } },
      include: { items: true, vendor: { select: DELIVERY_RULE_SELECT } },
    });
    const insideTn = isInsideTamilNadu(address);
    let deliveryDelta = 0;
    const deliveryUpdates: { id: string; deliveryTotal: number }[] = [];
    for (const vo of vendorOrders) {
      if (!vo.vendor.deliveryRuleEnabled) continue;
      const itemsValue = vo.items.reduce((sum, item) => {
        const rate = toNumber(item.cgst) + toNumber(item.sgst) + toNumber(item.igst);
        return sum + toNumber(item.price) * item.quantity * (1 + rate / 100);
      }, 0);
      const charge = ruleDeliveryCharge(vo.vendor, Math.round(itemsValue * 100) / 100, insideTn);
      const old = toNumber(vo.deliveryTotal);
      if (charge !== old) {
        deliveryDelta += charge - old;
        deliveryUpdates.push({ id: vo.id, deliveryTotal: charge });
      }
    }
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id } });
    await this.prisma.$transaction(async (tx) => {
      for (const u of deliveryUpdates) {
        await tx.vendorOrder.update({ where: { id: u.id }, data: { deliveryTotal: u.deliveryTotal } });
      }
      await tx.order.update({
        where: { id },
        data: {
          addressId,
          ...(deliveryDelta !== 0
            ? {
                deliveryTotal: Math.max(0, toNumber(order.deliveryTotal) + deliveryDelta),
                orderAmount: Math.max(0, toNumber(order.orderAmount) + (order.showDelivery ? deliveryDelta : 0)),
              }
            : {}),
        },
      });
    });
    await this.emailService
      .notifyOrderChanged(id, vendorOrders.map((vo) => vo.id), 'address')
      .catch((e) => this.logger.error(`Address change emails failed for order ${id}: ${(e as Error).message}`));
    const updated = await this.prisma.order.findUniqueOrThrow({ where: { id }, include: FULL_INCLUDE });
    return this.toDetailResponse(updated);
  }

  /** Records that the cancelled part of an online-paid order has been refunded, and tells the
   * customer. The refund itself is sent outside Mint+ (UPI / bank); this is the record of it. */
  async recordRefund(orderId: string, vendorOrderId: string, amount: number, note?: string) {
    const vendorOrder = await this.assertVendorOrderBelongsToOrder(orderId, vendorOrderId);
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    if (vendorOrder.status !== OrderStatus.CANCELLED) {
      throw new BadRequestException('Only a cancelled part of an order can be refunded');
    }
    if (order.paymentStatus !== 'SUCCESS') {
      throw new BadRequestException('This order was not paid online, so there is nothing to refund');
    }
    if (vendorOrder.refundedAt) {
      throw new BadRequestException('A refund has already been recorded for this part of the order');
    }
    await this.prisma.vendorOrder.update({
      where: { id: vendorOrderId },
      data: { refundedAmount: amount, refundedAt: new Date(), refundNote: note?.trim() || null },
    });
    await this.emailService
      .notifyRefund(vendorOrderId)
      .catch((e) => this.logger.error(`Refund email failed for order ${orderId}: ${(e as Error).message}`));
    const updated = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId }, include: FULL_INCLUDE });
    return this.toDetailResponse(updated);
  }

  /** Edits item quantities (0 removes a line) and recomputes both the whole-order totals and
   * each affected VendorOrder's own subtotal/gst/delivery from its remaining items. Quantity
   * reductions restore that much stock; a vendor order left with no items is cancelled. */
  async updateItems(id: string, itemUpdates: OrderItemQuantityDto[]) {
    const existing = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        address: true,
        vendorOrders: { include: { vendor: { select: DELIVERY_RULE_SELECT } } },
      },
    });
    if (!existing) {
      throw new NotFoundException('Order not found');
    }
    this.assertEditable(existing.orderStatus);

    const itemsById = new Map(existing.items.map((item) => [item.id, item]));
    const vendorOrderById = new Map(existing.vendorOrders.map((vo) => [vo.id, vo]));
    for (const update of itemUpdates) {
      const item = itemsById.get(update.itemId);
      if (!item) {
        throw new BadRequestException(`Item ${update.itemId} does not belong to this order`);
      }
      const vendorOrder = vendorOrderById.get(item.vendorOrderId);
      if (vendorOrder && LOCKED_STATUSES.includes(vendorOrder.status)) {
        throw new BadRequestException(`That item's vendor order is already ${vendorOrder.status.toLowerCase()} and can no longer be edited`);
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

    // Sellers with a delivery rule charge once per vendor order, worked out again from what is
    // left of their items (their items carry deliveryCost 0, so nothing above counted them).
    const insideTn = isInsideTamilNadu(existing.address);
    const ruleDeliveryByVendorOrder = new Map<string, number>();
    for (const vo of existing.vendorOrders) {
      if (!vo.vendor.deliveryRuleEnabled || vo.status === OrderStatus.CANCELLED) continue;
      const voItems = remaining.filter((item) => item.vendorOrderId === vo.id);
      if (voItems.length === 0) continue;
      const itemsValue = voItems.reduce((sum, item) => {
        const quantity = updatesById.get(item.id) ?? item.quantity;
        const rate = toNumber(item.cgst) + toNumber(item.sgst) + toNumber(item.igst);
        return sum + toNumber(item.price) * quantity * (1 + rate / 100);
      }, 0);
      const charge = ruleDeliveryCharge(vo.vendor, Math.round(itemsValue * 100) / 100, insideTn);
      ruleDeliveryByVendorOrder.set(vo.id, charge);
      deliveryTotal += charge;
    }

    const couponAmount = toNumber(existing.couponAmount);
    // GST is always part of the charged total -- see order-totals.util.ts for why showGst must
    // never zero it out here; it only controls the invoice's presentation.
    const orderAmount = Math.max(
      0,
      subtotal + gstTotal + (existing.showDelivery ? deliveryTotal : 0) - couponAmount,
    );

    const affectedVendorOrderIds = new Set([...toDelete, ...remaining].map((item) => item.vendorOrderId));
    const lowStockCrossings: StockMovementResult[] = [];

    await this.prisma.$transaction(async (tx) => {
      for (const item of toDelete) {
        await recordStockMovement(tx, {
          productId: item.productId,
          quantity: item.quantity,
          reason: StockMovementReason.ORDER_CANCELLED,
          referenceType: 'OrderItem',
          referenceId: item.id,
          note: 'Line removed by admin',
        });
        await tx.orderItem.delete({ where: { id: item.id } });
      }

      for (const item of remaining) {
        const newQuantity = updatesById.get(item.id);
        if (newQuantity === undefined || newQuantity === item.quantity) continue;
        const delta = item.quantity - newQuantity; // positive when reduced -> that much stock comes back
        const movement = await recordStockMovement(tx, {
          productId: item.productId,
          quantity: delta,
          reason: delta > 0 ? StockMovementReason.ORDER_CANCELLED : StockMovementReason.ORDER_PLACED,
          referenceType: 'OrderItem',
          referenceId: item.id,
          note: 'Quantity adjusted by admin',
        });
        if (movement.crossedIntoLowStock) lowStockCrossings.push(movement);
        await tx.orderItem.update({ where: { id: item.id }, data: { quantity: newQuantity } });
      }

      for (const vendorOrderId of affectedVendorOrderIds) {
        const items = await tx.orderItem.findMany({ where: { vendorOrderId } });
        if (items.length === 0) {
          await tx.vendorOrder.update({
            where: { id: vendorOrderId },
            data: {
              status: OrderStatus.CANCELLED,
              cancelReason: 'All items removed by admin',
              cancelledAt: new Date(),
              subtotal: 0,
              gstTotal: 0,
              deliveryTotal: 0,
            },
          });
          continue;
        }
        let voSubtotal = 0;
        let voGst = 0;
        let voDelivery = 0;
        for (const item of items) {
          const lineAmount = toNumber(item.price) * item.quantity;
          const rate = toNumber(item.cgst) + toNumber(item.sgst) + toNumber(item.igst);
          voSubtotal += lineAmount;
          voGst += (lineAmount * rate) / 100;
          voDelivery += toNumber(item.deliveryCost) * item.quantity;
        }
        await tx.vendorOrder.update({
          where: { id: vendorOrderId },
          data: {
            subtotal: voSubtotal,
            gstTotal: voGst,
            deliveryTotal: ruleDeliveryByVendorOrder.get(vendorOrderId) ?? voDelivery,
          },
        });
      }

      await tx.order.update({ where: { id }, data: { orderAmount, gstTotal, deliveryTotal } });
      await this.rollupOrderStatusInto(tx, id);
    });

    await this.emailService
      .notifyOrderChanged(id, [...affectedVendorOrderIds], 'items')
      .catch((e) => this.logger.error(`Order change emails failed for order ${id}: ${(e as Error).message}`));

    if (lowStockCrossings.length > 0) {
      await this.emailService.notifyLowStock(lowStockCrossings);
    }

    const updated = await this.prisma.order.findUniqueOrThrow({ where: { id }, include: FULL_INCLUDE });
    return this.toDetailResponse(updated);
  }

  private async rollupOrderStatusInto(tx: Prisma.TransactionClient, orderId: string): Promise<void> {
    const vendorOrders = await tx.vendorOrder.findMany({ where: { orderId } });
    const status = rollupOrderStatus(vendorOrders.map((vo) => vo.status));
    await tx.order.update({
      where: { id: orderId },
      data: { orderStatus: status, ...(status === OrderStatus.CANCELLED ? { cancelledAt: new Date() } : {}) },
    });
  }

  private async assertVendorOrderBelongsToOrder(orderId: string, vendorOrderId: string, include?: Prisma.VendorOrderInclude) {
    const vendorOrder = await this.prisma.vendorOrder.findUnique({
      where: { id: vendorOrderId },
      include,
    });
    if (!vendorOrder || vendorOrder.orderId !== orderId) {
      throw new NotFoundException('Vendor order not found on this order');
    }
    return vendorOrder;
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

  private toDetailResponse(order: FullOrder) {
    return {
      ...toOrderResponse(order),
      adminNote: order.adminNote,
      customer: { id: order.customer.id, name: order.customer.name, email: order.customer.email },
      address: order.address,
    };
  }
}
