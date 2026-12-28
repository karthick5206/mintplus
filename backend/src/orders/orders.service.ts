import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentMode, PaymentStatus, OrderStatus, StockMovementReason, type OrderItem, type Prisma } from '@prisma/client';
import type { Customer } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { toNumber } from '../common/decimal.mapper.js';
import { recordStockMovement, type StockMovementResult } from '../common/stock.util.js';
import { CouponsService } from '../coupons/coupons.service.js';
import { EmailService } from '../email/email.service.js';
import { PRODUCT_VENDOR_INCLUDE, toProductResponse } from '../catalog/catalog.mapper.js';
import { computeOrderTotals, type OrderLineInput } from './order-totals.util.js';
import { rollupOrderStatus } from './vendor-order.util.js';
import { DELIVERY_RULE_SELECT, isInsideTamilNadu, minOrderOf, ruleDeliveryCharge } from './delivery-rule.util.js';
import { financialYearLabel, formatOrderNumber } from './order-number.util.js';
import { toOrderResponse } from './orders.mapper.js';
import { PAYMENT_GATEWAY, type PaymentGateway } from './payment/payment-gateway.interface.js';
import { buildUpiPaymentDetails, upiPaymentRef } from './payment/upi-payment.util.js';
import type { CreateOrderDto, OrderItemInput } from './dto/create-order.dto.js';
import type { PreviewOrderDto } from './dto/preview-order.dto.js';
import type { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';

type ResolvedLine = OrderLineInput & { productId: string; quantity: number; vendorId: string };

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly couponsService: CouponsService,
    private readonly emailService: EmailService,
    private readonly config: ConfigService,
    @Inject(PAYMENT_GATEWAY) private readonly paymentGateway: PaymentGateway,
  ) {}

  /** Loads the requested products and resolves them into totals-calculator input, in a stable
   * order (by productId) so proration is deterministic whether it runs here, in create(), or
   * later when the invoice re-derives the same numbers from the stored order. Each line carries
   * its own product's vendorId so create() can split it into that vendor's VendorOrder. */
  private async resolveLines(items: OrderItemInput[]) {
    const productIds = [...new Set(items.map((item) => item.productId))];
    const products = await this.prisma.product.findMany({ where: { id: { in: productIds }, isActive: true } });
    if (products.length !== productIds.length) {
      throw new BadRequestException('One or more products are unavailable');
    }
    const productById = new Map(products.map((p) => [p.id, p]));
    const sortedItems = [...items].sort((a, b) => a.productId.localeCompare(b.productId));

    const lines: ResolvedLine[] = sortedItems.map((item) => {
      const product = productById.get(item.productId)!;
      return {
        productId: product.id,
        vendorId: product.vendorId,
        quantity: item.quantity,
        price: toNumber(product.price),
        cgst: toNumber(product.cgst),
        sgst: toNumber(product.sgst),
        igst: toNumber(product.igst),
        deliveryCost: toNumber(product.deliveryCost),
      };
    });
    return { lines, productById };
  }

  /** Whether to show GST/delivery on the combined order total. Each Vendor carries its own
   * preference (e.g. a non-GST-registered seller); when a cart spans vendors that disagree, we
   * play it conservative and only show the figure on the combined total when every vendor in the
   * cart agrees to show it -- each VendorOrder still records its own accurate subtotal/gst/delivery
   * regardless. */
  private async resolveDisplayFlags(vendorIds: string[]) {
    const vendors = await this.prisma.vendor.findMany({ where: { id: { in: vendorIds } } });
    const showGst = vendors.length > 0 && vendors.every((v) => v.showGst);
    const showDelivery = vendors.length > 0 && vendors.every((v) => v.showDelivery);
    return { showGst, showDelivery };
  }

  /** Applies each seller's delivery rule (if it has one) to the resolved lines: a rule seller's
   * lines get deliveryCost 0 and the seller's one charge for the order goes into ruleCharges,
   * based on what the customer pays for that seller's items and whether the address is inside
   * Tamil Nadu. Sellers without a rule keep charging per product. */
  private async applyDeliveryRules(
    lines: ResolvedLine[],
    address: { state?: string | null; pincode?: string | null } | null,
  ) {
    const vendorIds = [...new Set(lines.map((l) => l.vendorId))];
    const vendors = await this.prisma.vendor.findMany({
      where: { id: { in: vendorIds } },
      select: { id: true, name: true, ...DELIVERY_RULE_SELECT },
    });
    const insideTn = isInsideTamilNadu(address);
    const ruleCharges = new Map<string, number>();
    // Sellers whose items in this cart come to less than their minimum order.
    const minOrderShortfalls: { vendorId: string; vendorName: string; minOrderAmount: number; itemsValue: number }[] = [];
    for (const vendor of vendors) {
      const raw = lines
        .filter((l) => l.vendorId === vendor.id)
        .reduce((sum, l) => sum + l.price * l.quantity * (1 + (l.cgst + l.sgst + l.igst) / 100), 0);
      const itemsValue = Math.round(raw * 100) / 100;
      const min = minOrderOf(vendor);
      if (min != null && itemsValue < min) {
        minOrderShortfalls.push({ vendorId: vendor.id, vendorName: vendor.name, minOrderAmount: min, itemsValue });
      }
      if (vendor.deliveryRuleEnabled) ruleCharges.set(vendor.id, ruleDeliveryCharge(vendor, itemsValue, insideTn));
    }
    const adjusted = lines.map((l) => (ruleCharges.has(l.vendorId) ? { ...l, deliveryCost: 0 } : l));
    const extraDelivery = [...ruleCharges.values()].reduce((a, b) => a + b, 0);
    return { lines: adjusted, ruleCharges, extraDelivery, minOrderShortfalls };
  }

  /** Preview-only: validates a coupon and returns the exact totals an order would charge,
   * without creating anything. Used by the checkout screen so what the customer sees always
   * matches what create() will actually charge -- both call the same calculator. */
  async preview(customer: Customer, dto: PreviewOrderDto) {
    const { lines: rawLines } = await this.resolveLines(dto.items);
    const { showDelivery } = await this.resolveDisplayFlags([...new Set(rawLines.map((l) => l.vendorId))]);
    // The delivery address decides the seller delivery rules (inside/outside Tamil Nadu); before
    // one is picked the preview assumes Tamil Nadu.
    const address = dto.addressId
      ? await this.prisma.address.findFirst({ where: { id: dto.addressId, customerId: customer.id } })
      : null;
    const { lines, extraDelivery, minOrderShortfalls } = await this.applyDeliveryRules(rawLines, address);

    const rawSubtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

    let coupon: { couponId: string; code: string; name: string; offerAmount: number } | null = null;
    if (dto.couponCode) {
      coupon = await this.couponsService.check(dto.couponCode, customer.id, rawSubtotal);
    }

    const totals = computeOrderTotals(lines, coupon?.offerAmount ?? 0, { showDelivery, extraDelivery });
    return {
      subtotal: totals.subtotal,
      taxableTotal: totals.taxableTotal,
      gstTotal: totals.gstTotal,
      deliveryTotal: totals.deliveryTotal,
      orderAmount: totals.orderAmount,
      // Non-empty = the order can't be placed yet (create() rejects it); clients show why.
      minOrderShortfalls,
      coupon: coupon ? { code: coupon.code, name: coupon.name, offerAmount: coupon.offerAmount } : null,
    };
  }

  async create(customer: Customer, dto: CreateOrderDto) {
    const address = await this.prisma.address.findFirst({
      where: { id: dto.addressId, customerId: customer.id },
    });
    if (!address) {
      throw new BadRequestException('Address does not belong to this customer');
    }

    const { lines: rawLines, productById } = await this.resolveLines(dto.items);
    const { lines, ruleCharges, extraDelivery, minOrderShortfalls } = await this.applyDeliveryRules(rawLines, address);
    if (minOrderShortfalls.length > 0) {
      const s = minOrderShortfalls[0];
      throw new BadRequestException(
        `Minimum order from ${s.vendorName} is ₹${s.minOrderAmount.toLocaleString('en-IN')}. Please add ₹${(Math.round((s.minOrderAmount - s.itemsValue) * 100) / 100).toLocaleString('en-IN')} more from this seller.`,
      );
    }
    const vendorIds = [...new Set(lines.map((l) => l.vendorId))];
    const { showGst, showDelivery } = await this.resolveDisplayFlags(vendorIds);
    const rawSubtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

    const { order, lowStockCrossings } = await this.prisma.$transaction(async (tx) => {
      const lowStockCrossings: StockMovementResult[] = [];
      let couponId: string | undefined;
      let couponAmount = 0;
      if (dto.couponCode) {
        const coupon = await this.couponsService.checkForUpdate(tx, dto.couponCode, customer.id, rawSubtotal);
        couponId = coupon.couponId;
        couponAmount = coupon.offerAmount;
      }

      const totals = computeOrderTotals(lines, couponAmount, { showDelivery, extraDelivery });

      // Atomic within this transaction: the upsert's increment is a single locked row update, so
      // two orders created at the same instant still get distinct, gapless sequence numbers.
      const now = new Date();
      const financialYear = financialYearLabel(now);
      const sequence = await tx.orderSequence.upsert({
        where: { financialYear },
        create: { financialYear, lastNumber: 1 },
        update: { lastNumber: { increment: 1 } },
      });
      const orderNumber = formatOrderNumber(financialYear, now, sequence.lastNumber);

      const created = await tx.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          addressId: address.id,
          paymentMode: dto.paymentMode,
          orderAmount: totals.orderAmount,
          gstTotal: totals.gstTotal,
          deliveryTotal: totals.deliveryTotal,
          showGst,
          showDelivery,
          couponId,
          couponAmount: totals.couponAmount,
          paymentStatus: PaymentStatus.PENDING,
          paymentRef:
            dto.paymentMode === PaymentMode.UPI ? upiPaymentRef(customer.id, dto.items, totals.orderAmount) : null,
          orderStatus: OrderStatus.PLACED,
        },
      });

      // Group this order's (already coupon-prorated) lines by vendor -- one VendorOrder per
      // vendor present in the cart, each carrying only its own lines' share of the totals.
      const indicesByVendor = new Map<string, number[]>();
      lines.forEach((line, index) => {
        const bucket = indicesByVendor.get(line.vendorId) ?? [];
        bucket.push(index);
        indicesByVendor.set(line.vendorId, bucket);
      });

      const createdItems: OrderItem[] = [];
      for (const [vendorId, indices] of indicesByVendor) {
        const vendorOrder = await tx.vendorOrder.create({
          data: {
            orderId: created.id,
            vendorId,
            status: OrderStatus.PLACED,
            subtotal: indices.reduce((sum, i) => sum + totals.lines[i].lineAmount, 0),
            gstTotal: indices.reduce((sum, i) => sum + totals.lines[i].taxAmount, 0),
            deliveryTotal:
              ruleCharges.get(vendorId) ?? indices.reduce((sum, i) => sum + lines[i].deliveryCost * lines[i].quantity, 0),
          },
        });

        for (const i of indices) {
          const line = lines[i];
          const product = productById.get(line.productId)!;
          const item = await tx.orderItem.create({
            data: {
              orderId: created.id,
              vendorOrderId: vendorOrder.id,
              productId: product.id,
              productNameSnapshot: product.name,
              productLogoSnapshot: product.logoUrl,
              cgst: product.cgst,
              sgst: product.sgst,
              igst: product.igst,
              units: product.units,
              hsnCode: product.hsnCode,
              quantity: line.quantity,
              price: product.price,
              mrp: product.mrp,
              offerAmount: product.offerAmount,
              // A rule seller's charge is per order (on the VendorOrder), not per item.
              deliveryCost: ruleCharges.has(vendorId) ? 0 : product.deliveryCost,
            },
          });
          createdItems.push(item);

          // Tracked, not yet enforced -- see recordStockMovement's doc comment.
          const movement = await recordStockMovement(tx, {
            productId: product.id,
            quantity: -line.quantity,
            reason: StockMovementReason.ORDER_PLACED,
            referenceType: 'OrderItem',
            referenceId: item.id,
          });
          if (movement.crossedIntoLowStock) lowStockCrossings.push(movement);
        }
      }

      if (couponId) {
        await this.couponsService.redeem(tx, couponId);
      }

      return { order: { ...created, items: createdItems }, lowStockCrossings };
    });

    if (lowStockCrossings.length > 0) {
      await this.emailService.notifyLowStock(lowStockCrossings);
    }

    await this.emailService.notifyOrderPlaced(customer.email, {
      id: order.id,
      orderNumber: order.orderNumber,
      orderAmount: toNumber(order.orderAmount),
      paymentMode: order.paymentMode,
      items: order.items.map((item) => ({
        productName: item.productNameSnapshot,
        quantity: item.quantity,
        productLogo: item.productLogoSnapshot,
      })),
    });

    await this.emailService.notifyVendorsOfOrder(order.id).catch((error) => {
      this.logger.error(`Seller order email failed for ${order.id}: ${(error as Error).message}`);
    });

    if (dto.paymentMode === PaymentMode.ONLINE) {
      const session = await this.paymentGateway.createOrderSession({
        orderId: order.id,
        orderAmount: toNumber(order.orderAmount),
        customerPhone: customer.mobile ?? undefined,
        customerEmail: customer.email,
      });
      await this.prisma.order.update({
        where: { id: order.id },
        data: { cashfreeOrderId: session.cashfreeOrderId },
      });
      return { ...toOrderResponse(order), payment: session };
    }

    if (dto.paymentMode === PaymentMode.UPI) {
      const upiPayment = await this.getUpiPaymentDetails(order.paymentRef ?? order.id.slice(0, 8).toUpperCase(), toNumber(order.orderAmount));
      return { ...toOrderResponse(order), upiPayment };
    }

    return toOrderResponse(order);
  }

  /** No payment gateway involved -- a static UPI deep link/QR against the merchant's own VPA,
   * regenerable at any time since it's fully derived from the order's id and amount. Payment
   * confirmation is manual (admin marks the order paid in the CRM after checking their UPI
   * account), the same trust model as COD. */
  async getUpiPaymentDetails(reference: string, orderAmount: number) {
    const vpa = this.config.getOrThrow<string>('UPI_VPA');
    const payeeName = this.config.get<string>('BUSINESS_NAME', 'MintPlus');
    return buildUpiPaymentDetails({ vpa, payeeName, amount: orderAmount, reference });
  }

  /** Shows the customer the UPI QR/link *before* anything is committed to the database -- an
   * order only gets created once they come back and confirm they've paid (see create()). The
   * note embedded in the QR uses a throwaway reference rather than a real order id, since no
   * order exists yet at this point. */
  async previewUpi(customer: Customer, dto: PreviewOrderDto) {
    const totals = await this.preview(customer, dto);
    // Same reference create() stores on the order, so the payment can be matched to it.
    const upiPayment = await this.getUpiPaymentDetails(upiPaymentRef(customer.id, dto.items, totals.orderAmount), totals.orderAmount);
    return { ...totals, upiPayment };
  }

  /** The only status transition a customer can make on their own order is cancelling it -- this
   * cancels every one of its still-active VendorOrders (restoring their stock) and rolls the
   * parent order up to CANCELLED. Any other field on the dto is a legacy no-op; nothing in the
   * app sends anything else here. */
  async updateStatus(customer: Customer, orderId: string, dto: UpdateOrderStatusDto) {
    const order = await this.assertOwnership(customer.id, orderId);

    if (dto.orderStatus !== OrderStatus.CANCELLED) {
      return toOrderResponse(order);
    }

    // A customer can only cancel the parts of an order that haven't left the seller yet; parts
    // already shipped or delivered carry on.
    const cancellable = order.vendorOrders.filter(
      (vo) => vo.status === OrderStatus.PLACED || vo.status === OrderStatus.CONFIRMED,
    );
    if (cancellable.length === 0) {
      throw new BadRequestException(
        'This order has already been shipped, so it can no longer be cancelled. Please contact us for help.',
      );
    }
    const cancelIds = cancellable.map((vo) => vo.id);

    const updated = await this.prisma.$transaction(async (tx) => {
      const vendorOrders = await tx.vendorOrder.findMany({
        where: { id: { in: cancelIds } },
        include: { items: true },
      });
      for (const vendorOrder of vendorOrders) {
        await tx.vendorOrder.update({
          where: { id: vendorOrder.id },
          data: { status: OrderStatus.CANCELLED, cancelReason: 'Cancelled by customer', cancelledAt: new Date() },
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
      const all = await tx.vendorOrder.findMany({ where: { orderId: order.id }, select: { status: true } });
      const status = rollupOrderStatus(all.map((vo) => vo.status));
      return tx.order.update({
        where: { id: order.id },
        data: {
          orderStatus: status,
          cancelReason: 'Cancelled by customer',
          ...(status === OrderStatus.CANCELLED ? { cancelledAt: new Date() } : {}),
        },
        include: { items: true, vendorOrders: { include: { items: true, vendor: { select: { id: true, name: true } } } } },
      });
    });

    await this.emailService
      .notifyCancellation(order.id, cancelIds, 'Cancelled by customer', 'customer')
      .catch((error) => this.logger.error(`Cancellation emails failed for order ${order.id}: ${(error as Error).message}`));

    return toOrderResponse(updated);
  }

  async list(customerId: string) {
    const orders = await this.prisma.order.findMany({
      where: { customerId },
      include: { items: true, vendorOrders: { include: { items: true, vendor: { select: { id: true, name: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(toOrderResponse);
  }

  async getOne(customerId: string, id: string) {
    const order = await this.assertOwnership(customerId, id);
    return toOrderResponse(order);
  }

  /** Resolves a past order's line items against *today's* catalog -- current price, current
   * availability -- rather than replaying the historical snapshot, since re-ordering at what you
   * paid before (or an item that's since been deactivated) would be misleading. Items no longer
   * active are reported back separately rather than silently dropped, so the customer knows why
   * their cart doesn't have everything the original order did. */
  async reorderItems(customerId: string, id: string) {
    const order = await this.assertOwnership(customerId, id);

    const productIds = [...new Set(order.items.map((item) => item.productId))];
    const products = await this.prisma.product.findMany({ where: { id: { in: productIds }, isActive: true }, include: PRODUCT_VENDOR_INCLUDE });
    const productById = new Map(products.map((p) => [p.id, p]));

    const items: { product: ReturnType<typeof toProductResponse>; quantity: number }[] = [];
    const unavailable: string[] = [];
    for (const item of order.items) {
      const product = productById.get(item.productId);
      if (product) {
        items.push({ product: toProductResponse(product), quantity: item.quantity });
      } else {
        unavailable.push(item.productNameSnapshot);
      }
    }
    return { items, unavailable };
  }

  private async assertOwnership(customerId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, customerId },
      include: { items: true, vendorOrders: { include: { items: true, vendor: { select: { id: true, name: true } } } } },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }
}
