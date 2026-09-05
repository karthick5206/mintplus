import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { toNumber } from '../common/decimal.mapper.js';

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  async check(code: string, orderAmount: number) {
    const coupon = await this.prisma.coupon.findUnique({ where: { code } });
    const now = new Date();

    if (
      !coupon ||
      !coupon.isActive ||
      (coupon.validFrom && coupon.validFrom > now) ||
      (coupon.validTo && coupon.validTo < now)
    ) {
      throw new BadRequestException('Coupon code is not valid');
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
