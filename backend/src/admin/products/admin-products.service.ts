import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ProductApproval, StockMovementReason } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { recordStockMovement } from '../../common/stock.util.js';
import { EmailService } from '../../email/email.service.js';
import { StockAlertsService } from '../../stock-alerts/stock-alerts.service.js';
import { toAdminProductResponse } from './admin-products.mapper.js';
import type { UpsertProductDto } from './dto/upsert-product.dto.js';
import type { AdjustStockDto } from './dto/adjust-stock.dto.js';

const DEFAULT_LOW_STOCK_THRESHOLD = 5;

@Injectable()
export class AdminProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly stockAlertsService: StockAlertsService,
  ) {}

  async list(page = 1, limit = 50, approval?: ProductApproval) {
    const where = approval ? { approvalStatus: approval } : {};
    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items: items.map(toAdminProductResponse), page, limit, total };
  }

  async create(dto: UpsertProductDto) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id: dto.vendorId } });
    if (!vendor) {
      throw new BadRequestException('Vendor not found');
    }
    const product = await this.prisma.product.create({
      data: { ...dto, imageUrls: dto.imageUrls ?? [], lowStockThreshold: dto.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD },
    });
    return toAdminProductResponse(product);
  }

  async update(id: string, dto: Partial<UpsertProductDto>) {
    const existing = await this.assertExists(id);
    // An admin switching a seller's pending/rejected product on is an approval.
    const approval =
      dto.isActive === true && existing.approvalStatus !== ProductApproval.APPROVED
        ? { approvalStatus: ProductApproval.APPROVED, approvalNote: null }
        : {};
    const product = await this.prisma.product.update({ where: { id }, data: { ...dto, ...approval } });
    return toAdminProductResponse(product);
  }

  pendingCount() {
    return this.prisma.product
      .count({ where: { approvalStatus: ProductApproval.PENDING } })
      .then((count) => ({ count }));
  }

  /** Publishes a seller's product on the storefront. */
  async approve(id: string) {
    await this.assertExists(id);
    const product = await this.prisma.product.update({
      where: { id },
      data: { approvalStatus: ProductApproval.APPROVED, approvalNote: null, isActive: true },
    });
    return toAdminProductResponse(product);
  }

  /** Keeps the product off the storefront; the note tells the seller what to fix. */
  async reject(id: string, note: string) {
    await this.assertExists(id);
    const product = await this.prisma.product.update({
      where: { id },
      data: { approvalStatus: ProductApproval.REJECTED, approvalNote: note, isActive: false },
    });
    return toAdminProductResponse(product);
  }

  async deactivate(id: string) {
    await this.assertExists(id);
    await this.prisma.product.update({ where: { id }, data: { isActive: false } });
    return { success: true };
  }

  async adjustStock(id: string, dto: AdjustStockDto) {
    await this.assertExists(id);
    const { product, movement } = await this.prisma.$transaction(async (tx) => {
      const movement = await recordStockMovement(tx, {
        productId: id,
        quantity: dto.quantity,
        reason: StockMovementReason.MANUAL_ADJUSTMENT,
        referenceType: 'ManualAdjustment',
        referenceId: id,
        note: dto.reason,
      });
      return { product: await tx.product.findUniqueOrThrow({ where: { id } }), movement };
    });
    if (movement.crossedIntoLowStock) {
      await this.emailService.notifyLowStock([movement]);
    }
    if (movement.crossedIntoStock) {
      await this.stockAlertsService.notifySubscribersAndClear(id, movement.productName);
    }
    return toAdminProductResponse(product);
  }

  listStockMovements(productId: string) {
    return this.prisma.stockMovement.findMany({ where: { productId }, orderBy: { createdAt: 'desc' }, take: 100 });
  }

  private async assertExists(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }
}
