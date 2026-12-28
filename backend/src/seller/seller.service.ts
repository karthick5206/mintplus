import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { AdminRole, OrderStatus, ProductApproval, VendorStatus, type Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from '../email/email.service.js';
import { signToken } from '../common/signed-token.util.js';
import { toNumber } from '../common/decimal.mapper.js';
import { toAdminProductResponse } from '../admin/products/admin-products.mapper.js';
import { AdminProductsService } from '../admin/products/admin-products.service.js';
import { AdminOrdersService } from '../admin/orders/admin-orders.service.js';
import { AdminAuthService } from '../admin/auth/admin-auth.service.js';
import type { AdjustStockDto } from '../admin/products/dto/adjust-stock.dto.js';
import type { SellerUser } from './seller-jwt.strategy.js';
import type { DeliveryRuleDto } from '../common/delivery-rule.dto.js';
import type { SellerShopDto } from './dto/seller-account.dto.js';
import type { SellerProductDto, SellerUpdateProductDto } from './dto/seller-product.dto.js';

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const DEFAULT_LOW_STOCK_THRESHOLD = 5;
const STATUS_RANK: Record<OrderStatus, number> = {
  PLACED: 0,
  CONFIRMED: 1,
  SHIPPED: 2,
  DELIVERED: 3,
  CANCELLED: 4,
};

const ORDER_INCLUDE = {
  items: true,
  order: {
    select: {
      id: true,
      orderNumber: true,
      paymentMode: true,
      paymentStatus: true,
      createdAt: true,
      customer: { select: { name: true, mobile: true } },
      address: true,
    },
  },
} satisfies Prisma.VendorOrderInclude;

type SellerVendorOrder = Prisma.VendorOrderGetPayload<{ include: typeof ORDER_INCLUDE }>;

@Injectable()
export class SellerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly emailService: EmailService,
    private readonly adminProducts: AdminProductsService,
    private readonly adminOrders: AdminOrdersService,
    private readonly adminAuth: AdminAuthService,
  ) {}

  // ---------- auth

  async login(email: string, password: string) {
    const user = await this.prisma.adminUser.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: { vendor: true },
    });
    const ok = user && (await bcrypt.compare(password, user.passwordHash));
    if (!user || !ok || user.role !== AdminRole.VENDOR || !user.vendor) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (user.vendor.status !== VendorStatus.APPROVED) {
      throw new UnauthorizedException('This seller account is not active. Please contact Mint+.');
    }
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, role: user.role },
      {
        secret: this.config.getOrThrow<string>('ADMIN_JWT_SECRET'),
        expiresIn: this.config.get<string>('ADMIN_JWT_EXPIRES_IN', '12h') as JwtSignOptions['expiresIn'],
      },
    );
    return {
      accessToken,
      seller: { id: user.id, email: user.email, name: user.name, vendorId: user.vendor.id, vendorName: user.vendor.name },
    };
  }

  /** Same answer whether or not the email exists, so it can't be used to discover accounts. */
  async forgotPassword(email: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user || user.role !== AdminRole.VENDOR) return;
    const token = signToken(user.id, this.config.getOrThrow<string>('ADMIN_JWT_SECRET'), RESET_TOKEN_TTL_MS);
    const base = this.config.get<string>('ADMIN_BASE_URL', 'http://localhost:5173');
    await this.emailService.sendSellerPasswordReset(
      user.email,
      `${base}/seller/reset-password?id=${user.id}&token=${encodeURIComponent(token)}`,
    );
  }

  async resetPassword(sellerId: string, token: string, newPassword: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { id: sellerId } });
    if (!user || user.role !== AdminRole.VENDOR) {
      throw new UnauthorizedException('This reset link is invalid or has expired');
    }
    await this.adminAuth.resetPassword(sellerId, token, newPassword);
  }

  async me(seller: SellerUser) {
    const vendor = await this.prisma.vendor.findUniqueOrThrow({ where: { id: seller.vendorId } });
    return {
      id: seller.id,
      email: seller.email,
      name: seller.name,
      vendor: {
        id: vendor.id,
        name: vendor.name,
        contactName: vendor.contactName,
        email: vendor.email,
        phone: vendor.phone,
        gstin: vendor.gstin,
        businessAddress: vendor.businessAddress,
        showGst: vendor.showGst,
        shop: {
          slug: vendor.slug,
          logoUrl: vendor.logoUrl,
          tagline: vendor.tagline,
          about: vendor.about,
          instagram: vendor.instagram,
          whatsapp: vendor.whatsapp,
        },
        deliveryRule: {
          deliveryRuleEnabled: vendor.deliveryRuleEnabled,
          deliveryCharge: toNumber(vendor.deliveryCharge),
          freeDeliveryAbove: vendor.freeDeliveryAbove == null ? null : toNumber(vendor.freeDeliveryAbove),
          outsideTnCharge: toNumber(vendor.outsideTnCharge),
          minOrderAmount: vendor.minOrderAmount == null ? null : toNumber(vendor.minOrderAmount),
        },
      },
    };
  }

  async updateShop(seller: SellerUser, dto: SellerShopDto) {
    const clean = (v: string | null | undefined) => (v === undefined ? undefined : v?.trim() || null);
    await this.prisma.vendor.update({
      where: { id: seller.vendorId },
      data: {
        logoUrl: clean(dto.logoUrl),
        tagline: clean(dto.tagline),
        about: clean(dto.about),
        instagram: dto.instagram === undefined ? undefined : dto.instagram?.replace(/^@/, '') || null,
        whatsapp: clean(dto.whatsapp),
      },
    });
    return this.me(seller);
  }

  async changePassword(seller: SellerUser, currentPassword: string, newPassword: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { id: seller.id } });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new BadRequestException('Your current password is not correct');
    }
    if (currentPassword === newPassword) {
      throw new BadRequestException('Please choose a new password that is different from the current one');
    }
    await this.prisma.adminUser.update({
      where: { id: seller.id },
      data: { passwordHash: await bcrypt.hash(newPassword, 10) },
    });
  }

  async updateDeliveryRule(seller: SellerUser, dto: DeliveryRuleDto) {
    await this.prisma.vendor.update({
      where: { id: seller.vendorId },
      data: {
        deliveryRuleEnabled: dto.deliveryRuleEnabled,
        deliveryCharge: dto.deliveryCharge,
        freeDeliveryAbove: dto.freeDeliveryAbove ?? null,
        outsideTnCharge: dto.outsideTnCharge,
        minOrderAmount: dto.minOrderAmount && dto.minOrderAmount > 0 ? dto.minOrderAmount : null,
      },
    });
    return this.me(seller);
  }

  /** Sellers set to "GST hidden" (not GST registered) sell at fixed prices: whatever GST rate
   * arrives is forced to 0, so the price the seller types is exactly what the customer pays. */
  private async gstFields(seller: SellerUser) {
    const vendor = await this.prisma.vendor.findUniqueOrThrow({ where: { id: seller.vendorId }, select: { showGst: true } });
    return vendor.showGst ? {} : { cgst: 0, sgst: 0, igst: 0 };
  }

  // ---------- dashboard

  async dashboard(seller: SellerUser) {
    const vendorId = seller.vendorId;
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const [byApproval, live, lowStock, openOrders, month] = await Promise.all([
      this.prisma.product.groupBy({ by: ['approvalStatus'], where: { vendorId }, _count: true }),
      this.prisma.product.count({ where: { vendorId, isActive: true } }),
      this.prisma.product.count({ where: { vendorId, isActive: true, stockQuantity: { lte: 5 } } }),
      this.prisma.vendorOrder.count({
        where: { vendorId, status: { in: [OrderStatus.PLACED, OrderStatus.CONFIRMED, OrderStatus.SHIPPED] } },
      }),
      this.prisma.vendorOrder.aggregate({
        where: { vendorId, status: { not: OrderStatus.CANCELLED }, createdAt: { gte: monthStart } },
        _sum: { subtotal: true, gstTotal: true, deliveryTotal: true },
        _count: true,
      }),
    ]);
    const count = (s: ProductApproval) => byApproval.find((r) => r.approvalStatus === s)?._count ?? 0;
    return {
      products: {
        live,
        pending: count(ProductApproval.PENDING),
        rejected: count(ProductApproval.REJECTED),
        lowStock,
      },
      openOrders,
      thisMonth: {
        orders: month._count,
        sales:
          toNumber(month._sum.subtotal ?? 0) + toNumber(month._sum.gstTotal ?? 0) + toNumber(month._sum.deliveryTotal ?? 0),
      },
    };
  }

  // ---------- categories (shared list owned by Mint+; sellers only pick from it)

  categories() {
    return this.prisma.category.findMany({
      where: { isActive: true },
      select: { id: true, name: true, imageUrl: true },
      orderBy: { name: 'asc' },
    });
  }

  // ---------- products

  async listProducts(seller: SellerUser) {
    const products = await this.prisma.product.findMany({
      where: { vendorId: seller.vendorId },
      include: { category: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return products.map((p) => ({ ...toAdminProductResponse(p), categoryName: p.category.name }));
  }

  async createProduct(seller: SellerUser, dto: SellerProductDto) {
    await this.assertCategory(dto.categoryId);
    const product = await this.prisma.product.create({
      data: {
        ...dto,
        ...(await this.gstFields(seller)),
        vendorId: seller.vendorId,
        imageUrls: dto.imageUrls ?? [],
        lowStockThreshold: dto.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD,
        isTopSelling: false,
        // Hidden from the store until Mint+ approves it.
        isActive: false,
        approvalStatus: ProductApproval.PENDING,
      },
    });
    return toAdminProductResponse(product);
  }

  async updateProduct(seller: SellerUser, id: string, dto: SellerUpdateProductDto) {
    const existing = await this.assertOwnProduct(seller, id);
    if (dto.categoryId) await this.assertCategory(dto.categoryId);
    if (dto.isActive === true && existing.approvalStatus !== ProductApproval.APPROVED) {
      throw new BadRequestException('This product is waiting for Mint+ approval and cannot be shown on the store yet');
    }
    const { isActive, ...rest } = dto;
    const fields = Object.keys(rest).length > 0 ? { ...rest, ...(await this.gstFields(seller)) } : rest;
    const changesDetails = Object.keys(fields).length > 0;
    // Editing a rejected product sends it back for review.
    const resubmit =
      changesDetails && existing.approvalStatus === ProductApproval.REJECTED
        ? { approvalStatus: ProductApproval.PENDING, approvalNote: null }
        : {};
    const product = await this.prisma.product.update({
      where: { id },
      data: { ...fields, ...(isActive !== undefined ? { isActive } : {}), ...resubmit },
    });
    return toAdminProductResponse(product);
  }

  async adjustStock(seller: SellerUser, id: string, dto: AdjustStockDto) {
    await this.assertOwnProduct(seller, id);
    return this.adminProducts.adjustStock(id, dto);
  }

  async stockMovements(seller: SellerUser, id: string) {
    await this.assertOwnProduct(seller, id);
    return this.adminProducts.listStockMovements(id);
  }

  // ---------- orders

  async listOrders(seller: SellerUser, status: OrderStatus | undefined, page: number, limit: number) {
    const where: Prisma.VendorOrderWhereInput = { vendorId: seller.vendorId, ...(status ? { status } : {}) };
    const [items, total] = await Promise.all([
      this.prisma.vendorOrder.findMany({
        where,
        include: ORDER_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.vendorOrder.count({ where }),
    ]);
    return { items: items.map(toSellerOrder), page, limit, total };
  }

  async getOrder(seller: SellerUser, vendorOrderId: string) {
    return toSellerOrder(await this.assertOwnOrder(seller, vendorOrderId));
  }

  /** Sellers move their part of an order forward only: confirmed, shipped, delivered.
   * Cancellations and refunds stay with Mint+. */
  async updateOrderStatus(seller: SellerUser, vendorOrderId: string, status: OrderStatus) {
    const vo = await this.assertOwnOrder(seller, vendorOrderId);
    if (vo.status === OrderStatus.CANCELLED || vo.status === OrderStatus.DELIVERED) {
      throw new BadRequestException(`This order is already ${vo.status.toLowerCase()}`);
    }
    if (STATUS_RANK[status] <= STATUS_RANK[vo.status]) {
      throw new BadRequestException(`This order is already ${vo.status.toLowerCase()}`);
    }
    if (
      (status === OrderStatus.SHIPPED || status === OrderStatus.DELIVERED) &&
      vo.order.paymentMode === 'UPI' &&
      vo.order.paymentStatus !== 'SUCCESS'
    ) {
      throw new BadRequestException(
        "Mint+ hasn't confirmed this UPI payment yet. Please wait for the 'Payment received' email before shipping.",
      );
    }
    await this.adminOrders.updateVendorOrderStatus(vo.orderId, vo.id, status, 'seller');
    return this.getOrder(seller, vendorOrderId);
  }

  // ---------- helpers

  private async assertCategory(categoryId: string) {
    const category = await this.prisma.category.findFirst({ where: { id: categoryId, isActive: true } });
    if (!category) throw new BadRequestException('Category not found');
  }

  private async assertOwnProduct(seller: SellerUser, id: string) {
    const product = await this.prisma.product.findFirst({ where: { id, vendorId: seller.vendorId } });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  private async assertOwnOrder(seller: SellerUser, vendorOrderId: string): Promise<SellerVendorOrder> {
    const vo = await this.prisma.vendorOrder.findFirst({
      where: { id: vendorOrderId, vendorId: seller.vendorId },
      include: ORDER_INCLUDE,
    });
    if (!vo) throw new NotFoundException('Order not found');
    return vo;
  }
}

function toSellerOrder(vo: SellerVendorOrder) {
  const a = vo.order.address;
  return {
    id: vo.id,
    orderId: vo.orderId,
    orderNumber: vo.order.orderNumber ?? vo.orderId.slice(0, 8).toUpperCase(),
    status: vo.status,
    createdAt: vo.createdAt,
    paymentMode: vo.order.paymentMode,
    paymentStatus: vo.order.paymentStatus,
    subtotal: toNumber(vo.subtotal),
    gstTotal: toNumber(vo.gstTotal),
    deliveryTotal: toNumber(vo.deliveryTotal),
    total: toNumber(vo.subtotal) + toNumber(vo.gstTotal) + toNumber(vo.deliveryTotal),
    cancelReason: vo.cancelReason,
    customer: { name: vo.order.customer.name, mobile: vo.order.customer.mobile },
    address: [a.houseNo, a.addressLine, a.landmark, a.city, a.district, a.state, a.pincode].filter(Boolean).join(', '),
    items: vo.items.map((i) => ({
      id: i.id,
      productId: i.productId,
      name: i.productNameSnapshot,
      imageUrl: i.productLogoSnapshot,
      units: i.units,
      quantity: i.quantity,
      price: toNumber(i.price),
      gstRate: toNumber(i.cgst) + toNumber(i.sgst) + toNumber(i.igst),
    })),
  };
}
