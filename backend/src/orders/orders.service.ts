import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentMode, PaymentStatus, OrderStatus, type Prisma } from '@prisma/client';
import type { Customer } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { toNumber } from '../common/decimal.mapper.js';
import { CouponsService } from '../coupons/coupons.service.js';
import { EmailService } from '../email/email.service.js';
import { computeOrderTotals, type OrderLineInput } from './order-totals.util.js';
import { toOrderResponse } from './orders.mapper.js';
import { PAYMENT_GATEWAY, type PaymentGateway } from './payment/payment-gateway.interface.js';
import { buildUpiPaymentDetails } from './payment/upi-payment.util.js';
import type { CreateOrderDto, OrderItemInput } from './dto/create-order.dto.js';
import type { PreviewOrderDto } from './dto/preview-order.dto.js';
import type { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly couponsService: CouponsService,
    private readonly emailService: EmailService,
    private readonly config: ConfigService,
    @Inject(PAYMENT_GATEWAY) private readonly paymentGateway: PaymentGateway,
  ) {}

  /** Loads the requested products and resolves them into totals-calculator input, in a stable
   * order (by productId) so proration is deterministic whether it runs here, in create(), or
   * later when the invoice re-derives the same numbers from the stored order. */
  private async resolveLines(items: OrderItemInput[]) {
    const productIds = [...new Set(items.map((item) => item.productId))];
    const products = await this.prisma.product.findMany({ where: { id: { in: productIds }, isActive: true } });
    if (products.length !== productIds.length) {
      throw new BadRequestException('One or more products are unavailable');
    }
    const productById = new Map(products.map((p) => [p.id, p]));
    const sortedItems = [...items].sort((a, b) => a.productId.localeCompare(b.productId));

    const lines: (OrderLineInput & { productId: string; quantity: number })[] = sortedItems.map((item) => {
      const product = productById.get(item.productId)!;
      return {
        productId: product.id,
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

  /** Preview-only: validates a coupon and returns the exact totals an order would charge,
   * without creating anything. Used by the checkout screen so what the customer sees always
   * matches what create() will actually charge -- both call the same calculator. */
  async preview(customer: Customer, dto: PreviewOrderDto) {
    const { lines } = await this.resolveLines(dto.items);
    const vendor = await this.prisma.vendor.findFirst();
    const showGst = vendor?.showGst ?? true;
    const showDelivery = vendor?.showDelivery ?? true;

    const rawSubtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

    let coupon: { couponId: string; code: string; name: string; offerAmount: number } | null = null;
    if (dto.couponCode) {
      coupon = await this.couponsService.check(dto.couponCode, customer.id, rawSubtotal);
    }

    const totals = computeOrderTotals(lines, coupon?.offerAmount ?? 0, { showGst, showDelivery });
    return {
      subtotal: totals.subtotal,
      taxableTotal: totals.taxableTotal,
      gstTotal: totals.gstTotal,
      deliveryTotal: totals.deliveryTotal,
      orderAmount: totals.orderAmount,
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

    const { lines, productById } = await this.resolveLines(dto.items);
    const vendor = await this.prisma.vendor.findFirst();
    const showGst = vendor?.showGst ?? true;
    const showDelivery = vendor?.showDelivery ?? true;
    const rawSubtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

    const order = await this.prisma.$transaction(async (tx) => {
      let couponId: string | undefined;
      let couponAmount = 0;
      if (dto.couponCode) {
        const coupon = await this.couponsService.checkForUpdate(tx, dto.couponCode, customer.id, rawSubtotal);
        couponId = coupon.couponId;
        couponAmount = coupon.offerAmount;
      }

      const totals = computeOrderTotals(lines, couponAmount, { showGst, showDelivery });

      const itemsData = lines.map((line) => {
        const product = productById.get(line.productId)!;
        return {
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
          deliveryCost: product.deliveryCost,
        };
      });

      const created = await tx.order.create({
        data: {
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
          orderStatus: OrderStatus.PLACED,
          items: { create: itemsData },
        },
        include: { items: true },
      });

      if (couponId) {
        await this.couponsService.redeem(tx, couponId);
      }

      return created;
    });

    await this.emailService.notifyOrderPlaced(customer.email, {
      id: order.id,
      orderAmount: toNumber(order.orderAmount),
      paymentMode: order.paymentMode,
      items: order.items.map((item) => ({
        productName: item.productNameSnapshot,
        quantity: item.quantity,
        productLogo: item.productLogoSnapshot,
      })),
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
      const upiPayment = await this.getUpiPaymentDetails(order.id, toNumber(order.orderAmount));
      return { ...toOrderResponse(order), upiPayment };
    }

    return toOrderResponse(order);
  }

  /** No payment gateway involved -- a static UPI deep link/QR against the merchant's own VPA,
   * regenerable at any time since it's fully derived from the order's id and amount. Payment
   * confirmation is manual (admin marks the order paid in the CRM after checking their UPI
   * account), the same trust model as COD. */
  async getUpiPaymentDetails(orderId: string, orderAmount: number) {
    const vpa = this.config.getOrThrow<string>('UPI_VPA');
    const payeeName = this.config.get<string>('BUSINESS_NAME', 'MintPlus');
    return buildUpiPaymentDetails({ vpa, payeeName, amount: orderAmount, orderId });
  }

  async updateStatus(customer: Customer, orderId: string, dto: UpdateOrderStatusDto) {
    const order = await this.assertOwnership(customer.id, orderId);
    const updated = await this.prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: dto.paymentStatus,
        orderStatus: dto.orderStatus,
      },
      include: { items: true },
    });

    if (dto.orderStatus === OrderStatus.CANCELLED) {
      await this.emailService.notifyOrderCancelled(customer.email, order.id, 'Cancelled by customer');
    } else if (dto.orderStatus) {
      await this.emailService.notifyOrderStatusChanged(customer.email, order.id, dto.orderStatus);
    }

    return toOrderResponse(updated);
  }

  async list(customerId: string) {
    const orders = await this.prisma.order.findMany({
      where: { customerId },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(toOrderResponse);
  }

  async getOne(customerId: string, id: string) {
    const order = await this.assertOwnership(customerId, id);
    return toOrderResponse(order);
  }

  private async assertOwnership(customerId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, customerId },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }
}
