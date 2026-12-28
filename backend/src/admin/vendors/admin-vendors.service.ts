import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AdminRole, VendorStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { UpsertVendorDto } from './dto/upsert-vendor.dto.js';
import type { CreateSellerLoginDto } from './dto/seller-login.dto.js';

const BCRYPT_ROUNDS = 10;
const LOGIN_SELECT = { id: true, name: true, email: true, createdAt: true } as const;

@Injectable()
export class AdminVendorsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.vendor.findMany({
      include: { _count: { select: { products: true, categories: true, sellerLogins: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  getOne(id: string) {
    return this.assertExists(id);
  }

  /** Vendors are onboarded by our own team, not self-service -- created straight to APPROVED so
   * they're immediately assignable to products/categories, since the common case is the store
   * owner adding a vendor they already know and trust. */
  async create(dto: UpsertVendorDto) {
    if (dto.email) {
      const existing = await this.prisma.vendor.findUnique({ where: { email: dto.email } });
      if (existing) {
        throw new ConflictException('A vendor with this email already exists');
      }
    }
    return this.prisma.vendor.create({
      data: { ...dto, status: dto.status ?? VendorStatus.APPROVED },
    });
  }

  async update(id: string, dto: Partial<UpsertVendorDto>) {
    await this.assertExists(id);
    if (dto.email) {
      const existing = await this.prisma.vendor.findUnique({ where: { email: dto.email } });
      if (existing && existing.id !== id) {
        throw new ConflictException('A vendor with this email already exists');
      }
    }
    return this.prisma.vendor.update({ where: { id }, data: dto });
  }

  async setStatus(id: string, status: VendorStatus) {
    await this.assertExists(id);
    return this.prisma.vendor.update({ where: { id }, data: { status } });
  }

  async listLogins(vendorId: string) {
    await this.assertExists(vendorId);
    return this.prisma.adminUser.findMany({
      where: { vendorId, role: AdminRole.VENDOR },
      select: LOGIN_SELECT,
      orderBy: { createdAt: 'asc' },
    });
  }

  async createLogin(vendorId: string, dto: CreateSellerLoginDto) {
    await this.assertExists(vendorId);
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.adminUser.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('This email already has a Mint+ admin or seller login');
    }
    return this.prisma.adminUser.create({
      data: {
        name: dto.name.trim(),
        email,
        passwordHash: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
        role: AdminRole.VENDOR,
        vendorId,
      },
      select: LOGIN_SELECT,
    });
  }

  async setLoginPassword(vendorId: string, loginId: string, password: string) {
    await this.assertLogin(vendorId, loginId);
    await this.prisma.adminUser.update({
      where: { id: loginId },
      data: { passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS) },
    });
    return { success: true };
  }

  async deleteLogin(vendorId: string, loginId: string) {
    await this.assertLogin(vendorId, loginId);
    await this.prisma.adminUser.delete({ where: { id: loginId } });
    return { success: true };
  }

  /** Only ever touches VENDOR logins of this vendor, never a Mint+ admin account. */
  private async assertLogin(vendorId: string, loginId: string) {
    const login = await this.prisma.adminUser.findFirst({ where: { id: loginId, vendorId, role: AdminRole.VENDOR } });
    if (!login) {
      throw new NotFoundException('Seller login not found');
    }
    return login;
  }

  private async assertExists(id: string) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) {
      throw new NotFoundException('Vendor not found');
    }
    return vendor;
  }
}
