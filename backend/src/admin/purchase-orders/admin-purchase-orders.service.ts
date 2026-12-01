import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PurchaseOrderStatus, StockMovementReason, type Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { recordStockMovement } from '../../common/stock.util.js';
import { StockAlertsService } from '../../stock-alerts/stock-alerts.service.js';
import { toPurchaseOrderResponse } from './admin-purchase-orders.mapper.js';
import type { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto.js';
import type { ReceivePurchaseOrderLineInput } from './dto/receive-purchase-order.dto.js';

const FULL_INCLUDE = {
  supplier: true,
  vendor: { select: { id: true, name: true } },
  items: { include: { product: { select: { id: true, name: true, logoUrl: true, units: true } } } },
} satisfies Prisma.PurchaseOrderInclude;

const CLOSED_STATUSES: PurchaseOrderStatus[] = [PurchaseOrderStatus.RECEIVED, PurchaseOrderStatus.CANCELLED];

@Injectable()
export class AdminPurchaseOrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stockAlertsService: StockAlertsService,
  ) {}

  async list(page = 1, limit = 20) {
    const [items, total] = await Promise.all([
      this.prisma.purchaseOrder.findMany({
        include: FULL_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.purchaseOrder.count(),
    ]);
    return { items: items.map(toPurchaseOrderResponse), page, limit, total };
  }

  async getOne(id: string) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id }, include: FULL_INCLUDE });
    if (!po) {
      throw new NotFoundException('Purchase order not found');
    }
    return toPurchaseOrderResponse(po);
  }

  async create(dto: CreatePurchaseOrderDto) {
    const [supplier, vendor] = await Promise.all([
      this.prisma.supplier.findUnique({ where: { id: dto.supplierId } }),
      this.prisma.vendor.findUnique({ where: { id: dto.vendorId } }),
    ]);
    if (!supplier) throw new BadRequestException('Supplier not found');
    if (!vendor) throw new BadRequestException('Vendor not found');

    const created = await this.prisma.purchaseOrder.create({
      data: {
        supplierId: dto.supplierId,
        vendorId: dto.vendorId,
        expectedAt: dto.expectedAt ? new Date(dto.expectedAt) : undefined,
        note: dto.note,
        items: {
          create: dto.items.map((item) => ({
            productId: item.productId,
            orderedQty: item.orderedQty,
            costPrice: item.costPrice,
          })),
        },
      },
      include: FULL_INCLUDE,
    });
    return toPurchaseOrderResponse(created);
  }

  async updateStatus(id: string, status: 'DRAFT' | 'ORDERED' | 'CANCELLED') {
    const po = await this.assertExists(id);
    if (CLOSED_STATUSES.includes(po.status)) {
      throw new BadRequestException(`This purchase order is already ${po.status.toLowerCase().replace('_', ' ')}`);
    }
    const updated = await this.prisma.purchaseOrder.update({ where: { id }, data: { status }, include: FULL_INCLUDE });
    return toPurchaseOrderResponse(updated);
  }

  /** Records what actually arrived -- supports partial receipt across multiple deliveries, since
   * `receivedQty` on each line is *this call's* increment, not a running total. Bumps stock and
   * writes a PURCHASE_RECEIVED ledger entry per line, then derives the PO's overall status from
   * how much of each line has been received in total. */
  async receive(id: string, lines: ReceivePurchaseOrderLineInput[]) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id }, include: { items: true } });
    if (!po) {
      throw new NotFoundException('Purchase order not found');
    }
    if (po.status === PurchaseOrderStatus.CANCELLED) {
      throw new BadRequestException('Cannot receive a cancelled purchase order');
    }
    if (po.status === PurchaseOrderStatus.DRAFT) {
      throw new BadRequestException('Mark the purchase order as ordered before receiving stock');
    }

    const itemsById = new Map(po.items.map((item) => [item.id, item]));
    for (const line of lines) {
      const item = itemsById.get(line.itemId);
      if (!item) {
        throw new BadRequestException(`Item ${line.itemId} does not belong to this purchase order`);
      }
      if (item.receivedQty + line.receivedQty > item.orderedQty) {
        throw new BadRequestException(`Cannot receive more than the ordered quantity for ${item.id}`);
      }
    }

    const backInStockCrossings: { productId: string; productName: string }[] = [];

    await this.prisma.$transaction(async (tx) => {
      for (const line of lines) {
        const item = itemsById.get(line.itemId)!;
        await tx.purchaseOrderItem.update({
          where: { id: item.id },
          data: { receivedQty: { increment: line.receivedQty } },
        });
        const movement = await recordStockMovement(tx, {
          productId: item.productId,
          quantity: line.receivedQty,
          reason: StockMovementReason.PURCHASE_RECEIVED,
          referenceType: 'PurchaseOrder',
          referenceId: po.id,
        });
        if (movement.crossedIntoStock) {
          backInStockCrossings.push({ productId: item.productId, productName: movement.productName });
        }
      }

      const updatedItems = await tx.purchaseOrderItem.findMany({ where: { purchaseOrderId: id } });
      const allReceived = updatedItems.every((item) => item.receivedQty >= item.orderedQty);
      const anyReceived = updatedItems.some((item) => item.receivedQty > 0);
      await tx.purchaseOrder.update({
        where: { id },
        data: {
          status: allReceived
            ? PurchaseOrderStatus.RECEIVED
            : anyReceived
              ? PurchaseOrderStatus.PARTIALLY_RECEIVED
              : po.status,
        },
      });
    });

    for (const crossing of backInStockCrossings) {
      await this.stockAlertsService.notifySubscribersAndClear(crossing.productId, crossing.productName);
    }

    return this.getOne(id);
  }

  private async assertExists(id: string) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id } });
    if (!po) {
      throw new NotFoundException('Purchase order not found');
    }
    return po;
  }
}
