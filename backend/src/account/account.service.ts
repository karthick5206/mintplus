import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { toPublicCustomer } from '../common/customer.mapper.js';
import { toNumber } from '../common/decimal.mapper.js';
import type { Customer } from '@prisma/client';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';

@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  listMenus() {
    return this.prisma.accountMenu.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  me(customer: Customer) {
    return toPublicCustomer(customer);
  }

  async updateProfile(customerId: string, dto: UpdateProfileDto) {
    const updated = await this.prisma.customer.update({ where: { id: customerId }, data: dto });
    return toPublicCustomer(updated);
  }

  rewards(customer: Customer) {
    return {
      rewardPoints: toNumber(customer.rewardPoints),
      referralCode: customer.referralCode,
    };
  }
}
