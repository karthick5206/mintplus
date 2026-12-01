import { BadRequestException, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { toNumber } from '../common/decimal.mapper.js';

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  async check(code: string, customerId: string, orderAmount: number) {
    const coupon = await this.prisma.coupon.findUnique({ where: { code } });
    return this.validate(coupon, customerId, orderAmount);
  }

  /** Same validation, but against a transaction client so a row-lock is held between the check
   * and the redemption inside order creation -- prevents a one-time coupon being spent twice by
   * two concurrent requests. */
  async checkForUpdate(tx: Prisma.TransactionClient, code: string, customerId: string, orderAmount: number) {
    const coupon = await tx.coupon.findUnique({ where: { code } });
    return this.validate(coupon, customerId, orderAmount);
  }

  async redeem(tx: Prisma.TransactionClient, couponId: string) {
    await tx.coupon.update({ where: { id: couponId }, data: { redeemedAt: new Date() } });
  }

  /** Coupons this customer could actually apply right now, best discount first -- powers the
   * "available offers" suggestions shown at checkout instead of making customers hunt for a code. */
  async suggestions(customerId: string, orderAmount: number) {
    const now = new Date();
    const coupons = await this.prisma.coupon.findMany({
      where: {
        isActive: true,
        redeemedAt: null,
        minAmount: { lte: orderAmount },
        AND: [
          { OR: [{ validFrom: null }, { validFrom: { lte: now } }] },
          { OR: [{ validTo: null }, { validTo: { gte: now } }] },
          { OR: [{ maxAmount: null }, { maxAmount: { gte: orderAmount } }] },
          { OR: [{ customerId: null }, { customerId }] },
        ],
      },
      orderBy: { offerAmount: 'desc' },
      take: 10,
    });

    return coupons.map((coupon) => ({
      code: coupon.code,
      name: coupon.name,
      description: coupon.description,
      offerAmount: toNumber(coupon.offerAmount),
      minAmount: toNumber(coupon.minAmount),
      discount: Math.min(toNumber(coupon.offerAmount), orderAmount),
    }));
  }

  private validate(
    coupon: Awaited<ReturnType<PrismaService['coupon']['findUnique']>>,
    customerId: string,
    orderAmount: number,
  ) {
    const now = new Date();

    if (
      !coupon ||
      !coupon.isActive ||
      (coupon.validFrom && coupon.validFrom > now) ||
      (coupon.validTo && coupon.validTo < now)
    ) {
      throw new BadRequestException('Coupon code is not valid');
    }
    if (coupon.customerId && coupon.customerId !== customerId) {
      throw new BadRequestException('This coupon is not valid for your account');
    }
    if (coupon.redeemedAt) {
      throw new BadRequestException('This coupon has already been used');
    }
    if (orderAmount < toNumber(coupon.minAmount)) {
      throw new BadRequestException(`Minimum order amount for this coupon is ${toNumber(coupon.minAmount)}`);
    }
    if (coupon.maxAmount && orderAmount > toNumber(coupon.maxAmount)) {
      throw new BadRequestException(`Maximum order amount for this coupon is ${toNumber(coupon.maxAmount)}`);
    }

    return {
      couponId: coupon.id,
      code: coupon.code,
      name: coupon.name,
      offerAmount: toNumber(coupon.offerAmount),
    };
  }
}
