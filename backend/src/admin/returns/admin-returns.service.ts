import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ReturnStatus, StockMovementReason, type Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toNumber } from '../../common/decimal.mapper.js';
import { recordStockMovement } from '../../common/stock.util.js';
import { StockAlertsService } from '../../stock-alerts/stock-alerts.service.js';
import { CreditNoteService } from '../../invoices/credit-note.service.js';
import { toReturnResponse } from './admin-returns.mapper.js';
import type { CreateReturnDto } from './dto/create-return.dto.js';

const FULL_INCLUDE = {
  items: { include: { orderItem: true } },
  vendorOrder: { include: { vendor: { select: { id: true, name: true } } } },
  order: { include: { customer: { select: { id: true, name: true, email: true } } } },
} satisfies Prisma.ReturnInclude;

@Injectable()
export class AdminReturnsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly creditNoteService: CreditNoteService,
    private readonly stockAlertsService: StockAlertsService,
  ) {}

  async list(status?: ReturnStatus) {
    const returns = await this.prisma.return.findMany({
      where: status ? { status } : {},
      include: FULL_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return returns.map(toReturnResponse);
  }

  async getOne(id: string) {
    const ret = await this.prisma.return.findUnique({ where: { id }, include: FULL_INCLUDE });
    if (!ret) {
      throw new NotFoundException('Return not found');
    }
    return toReturnResponse(ret);
  }

  async create(dto: CreateReturnDto) {
    const vendorOrder = await this.prisma.vendorOrder.findUnique({
      where: { id: dto.vendorOrderId },
      include: { items: true },
    });
    if (!vendorOrder) {
      throw new BadRequestException('Vendor order not found');
    }

    const itemsById = new Map(vendorOrder.items.map((item) => [item.id, item]));
    for (const line of dto.items) {
      const item = itemsById.get(line.orderItemId);
      if (!item) {
        throw new BadRequestException(`Item ${line.orderItemId} does not belong to this vendor order`);
      }
      if (line.quantity > item.quantity) {
        throw new BadRequestException(`Cannot return more than was ordered for ${line.orderItemId}`);
      }
    }

    const created = await this.prisma.return.create({
      data: {
        orderId: vendorOrder.orderId,
        vendorOrderId: vendorOrder.id,
        reason: dto.reason,
        items: {
          create: dto.items.map((item) => ({
            orderItemId: item.orderItemId,
            quantity: item.quantity,
            restock: item.restock ?? true,
          })),
        },
      },
      include: FULL_INCLUDE,
    });
    return toReturnResponse(created);
  }

  async approve(id: string) {
    const ret = await this.assertExists(id);
    if (ret.status !== ReturnStatus.REQUESTED) {
      throw new BadRequestException(`This return is already ${ret.status.toLowerCase()}`);
    }
    const updated = await this.prisma.return.update({ where: { id }, data: { status: ReturnStatus.APPROVED }, include: FULL_INCLUDE });
    return toReturnResponse(updated);
  }

  async reject(id: string) {
    const ret = await this.assertExists(id);
    if (ret.status !== ReturnStatus.REQUESTED) {
      throw new BadRequestException(`This return is already ${ret.status.toLowerCase()}`);
    }
    const updated = await this.prisma.return.update({ where: { id }, data: { status: ReturnStatus.REJECTED }, include: FULL_INCLUDE });
    return toReturnResponse(updated);
  }

  /** Restocks every line marked `restock: true` and issues a GST credit note for the full
   * returned value against the original order's invoice, via the existing credit-note flow --
   * no separate refund-document logic needed. */
  async complete(id: string) {
    const ret = await this.prisma.return.findUnique({ where: { id }, include: { items: { include: { orderItem: true } } } });
    if (!ret) {
      throw new NotFoundException('Return not found');
    }
    if (ret.status !== ReturnStatus.APPROVED) {
      throw new BadRequestException('Only an approved return can be completed');
    }

    let taxableAdjustment = 0;
    let cgstAdjustment = 0;
    let sgstAdjustment = 0;
    let igstAdjustment = 0;
    for (const line of ret.items) {
      const unitPrice = toNumber(line.orderItem.price);
      const lineTaxable = unitPrice * line.quantity;
      taxableAdjustment += lineTaxable;
      cgstAdjustment += (lineTaxable * toNumber(line.orderItem.cgst)) / 100;
      sgstAdjustment += (lineTaxable * toNumber(line.orderItem.sgst)) / 100;
      igstAdjustment += (lineTaxable * toNumber(line.orderItem.igst)) / 100;
    }
    const refundAmount = taxableAdjustment + cgstAdjustment + sgstAdjustment + igstAdjustment;

    const backInStockCrossings: { productId: string; productName: string }[] = [];

    await this.prisma.$transaction(async (tx) => {
      for (const line of ret.items) {
        if (!line.restock) continue;
        const movement = await recordStockMovement(tx, {
          productId: line.orderItem.productId,
          quantity: line.quantity,
          reason: StockMovementReason.RETURN_RESTOCKED,
          referenceType: 'Return',
          referenceId: ret.id,
        });
        if (movement.crossedIntoStock) {
          backInStockCrossings.push({ productId: line.orderItem.productId, productName: movement.productName });
        }
      }
      await tx.return.update({ where: { id }, data: { status: ReturnStatus.COMPLETED, refundAmount } });
    });

    for (const crossing of backInStockCrossings) {
      await this.stockAlertsService.notifySubscribersAndClear(crossing.productId, crossing.productName);
    }

    const creditNote = await this.creditNoteService.create(ret.orderId, {
      reason: `Return: ${ret.reason}`,
      taxableAdjustment,
      cgstAdjustment,
      sgstAdjustment,
      igstAdjustment,
    });
    await this.prisma.return.update({ where: { id }, data: { creditNoteId: creditNote.id } });

    return this.getOne(id);
  }

  private async assertExists(id: string) {
    const ret = await this.prisma.return.findUnique({ where: { id } });
    if (!ret) {
      throw new NotFoundException('Return not found');
    }
    return ret;
  }
}
