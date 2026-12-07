import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from '../email/email.service.js';
import { toPublicCustomer } from '../common/customer.mapper.js';
import { toNumber } from '../common/decimal.mapper.js';
import type { Customer } from '@prisma/client';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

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

  /**
   * Customer-initiated account deletion. Orders are kept (the CRM's sales history and any
   * accounting records depend on them) but every piece of the customer's own data -- addresses,
   * wishlist, OTP history, refresh tokens, and their identity on the customer row itself -- is
   * wiped or anonymized. The freed-up email can be reused for a new signup afterwards.
   */
  async deleteAccount(customer: Customer) {
    const customerId = customer.id;
    // Orders keep a hard (non-cascading) FK to their delivery address, so an address that's
    // ever been shipped to must survive -- only addresses with no order history can be dropped.
    const referencedAddressIds = await this.prisma.order.findMany({
      where: { customerId },
      select: { addressId: true },
      distinct: ['addressId'],
    });

    await this.prisma.$transaction([
      this.prisma.address.deleteMany({
        where: { customerId, id: { notIn: referencedAddressIds.map((o) => o.addressId) } },
      }),
      this.prisma.wishlistItem.deleteMany({ where: { customerId } }),
      this.prisma.otpCode.deleteMany({ where: { customerId } }),
      this.prisma.refreshToken.deleteMany({ where: { customerId } }),
      // Push tokens and stock alerts would otherwise keep notifying a deleted account's device.
      this.prisma.deviceToken.deleteMany({ where: { customerId } }),
      this.prisma.stockAlert.deleteMany({ where: { customerId } }),
      this.prisma.customer.update({
        where: { id: customerId },
        data: {
          name: null,
          email: `deleted-${customerId}@deleted.mintplus.invalid`,
          mobile: null,
          gstin: null,
          profileImageUrl: null,
          passwordHash: null,
          rewardPoints: 0,
          isOtpVerified: false,
          deletedAt: new Date(),
        },
      }),
    ]);

    // Fire-and-forget: the account is already gone from the customer's point of view, so an
    // email-provider hiccup here shouldn't surface as a failed deletion.
    this.emailService.notifyAccountDeleted(customer.email, customer.name).catch(() => {});

    return { success: true };
  }
}
