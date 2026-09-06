import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PaymentMode, PaymentStatus, OrderStatus } from '@prisma/client';
import type { Customer } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { toNumber } from '../common/decimal.mapper.js';
import { CouponsService } from '../coupons/coupons.service.js';
import { EmailService } from '../email/email.service.js';
import { toOrderResponse } from './orders.mapper.js';
import { PAYMENT_GATEWAY, type PaymentGateway } from './payment/payment-gateway.interface.js';
import type { CreateOrderDto } from './dto/create-order.dto.js';
import type { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly couponsService: CouponsService,
    private readonly emailService: EmailService,
    @Inject(PAYMENT_GATEWAY) private readonly paymentGateway: PaymentGateway,
  ) {}

  async create(customer: Customer, dto: CreateOrderDto) {
    const address = await this.prisma.address.findFirst({
      where: { id: dto.addressId, customerId: customer.id },
    });
    if (!address) {
      throw new BadRequestException('Address does not belong to this customer');
    }

    const productIds = dto.items.map((item) => item.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    });
    if (products.length !== productIds.length) {
      throw new BadRequestException('One or more products are unavailable');
    }
    const productById = new Map(products.map((p) => [p.id, p]));
    const vendor = await this.prisma.vendor.findFirst();

    let subtotal = 0;
    let gstTotal = 0;
    let deliveryTotal = 0;
    const itemsData = dto.items.map((item) => {
      const product = productById.get(item.productId)!;
      const lineAmount = toNumber(product.price) * item.quantity;
      const taxRate = toNumber(product.cgst) + toNumber(product.sgst) + toNumber(product.igst);
      const lineTax = (lineAmount * taxRate) / 100;
      const lineDelivery = toNumber(product.deliveryCost) * item.quantity;

      subtotal += lineAmount;
      gstTotal += lineTax;
      deliveryTotal += lineDelivery;

      return {
        productId: product.id,
        productNameSnapshot: product.name,
        productLogoSnapshot: product.logoUrl,
        cgst: product.cgst,
        sgst: product.sgst,
        igst: product.igst,
        units: product.units,
        quantity: item.quantity,
        price: product.price,
        mrp: product.mrp,
        offerAmount: product.offerAmount,
        deliveryCost: product.deliveryCost,
      };
    });

    let couponId: string | undefined;
    let couponAmount = 0;
    if (dto.couponCode) {
      const coupon = await this.couponsService.check(dto.couponCode, subtotal);
      couponId = coupon.couponId;
      couponAmount = coupon.offerAmount;
    }

    const showGst = vendor?.showGst ?? true;
    const showDelivery = vendor?.showDelivery ?? true;
    const orderAmount = Math.max(
      0,
      subtotal + (showGst ? gstTotal : 0) + (showDelivery ? deliveryTotal : 0) - couponAmount,
    );

    const order = await this.prisma.order.create({
      data: {
        customerId: customer.id,
        addressId: address.id,
        paymentMode: dto.paymentMode,
        orderAmount,
        gstTotal,
        deliveryTotal,
        showGst,
        showDelivery,
        couponId,
        couponAmount,
        paymentStatus: PaymentStatus.PENDING,
        orderStatus: OrderStatus.PLACED,
        items: { create: itemsData },
      },
      include: { items: true },
    });

    await this.emailService.notifyOrderPlaced(customer.email, {
      id: order.id,
      orderAmount,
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
        orderAmount,
        customerPhone: customer.mobile ?? undefined,
        customerEmail: customer.email,
      });
      await this.prisma.order.update({
        where: { id: order.id },
        data: { cashfreeOrderId: session.cashfreeOrderId },
      });
      return { ...toOrderResponse(order), payment: session };
    }

    return toOrderResponse(order);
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
