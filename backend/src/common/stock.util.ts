import type { Prisma, StockMovementReason } from '@prisma/client';

export interface StockMovementResult {
  productId: string;
  productName: string;
  stockQuantity: number;
  lowStockThreshold: number | null;
  /** True only when this specific movement is what pushed the product to/below its low-stock
   * threshold -- never true for a movement that increases stock, even if the product is still low
   * afterward, so admin gets one alert per dip rather than one per order against an already-low
   * product. */
  crossedIntoLowStock: boolean;
  /** True only when this specific movement is what took the product from out-of-stock (<= 0) to
   * available again -- powers customer "notify me" back-in-stock alerts. Never true for a
   * decrementing movement. */
  crossedIntoStock: boolean;
}

/** Applies one signed change to a product's running stock count and records the ledger row that
 * explains it, always inside the same transaction as the order/PO/return action that caused it.
 * `quantity` is signed: negative decrements (a sale), positive increments (a cancellation restock,
 * a received purchase order, a returned item). Stock is allowed to go negative -- it is not yet
 * enforced at checkout (see orders.service.ts), only tracked, since every product defaulted to 0
 * on migration and enforcing immediately would block all sales until real counts are entered. */
export async function recordStockMovement(
  tx: Prisma.TransactionClient,
  params: {
    productId: string;
    quantity: number;
    reason: StockMovementReason;
    referenceType: string;
    referenceId: string;
    note?: string;
  },
): Promise<StockMovementResult> {
  const before = await tx.product.findUniqueOrThrow({
    where: { id: params.productId },
    select: { name: true, stockQuantity: true, lowStockThreshold: true },
  });

  if (params.quantity !== 0) {
    await tx.product.update({
      where: { id: params.productId },
      data: { stockQuantity: { increment: params.quantity } },
    });
    await tx.stockMovement.create({
      data: {
        productId: params.productId,
        quantity: params.quantity,
        reason: params.reason,
        referenceType: params.referenceType,
        referenceId: params.referenceId,
        note: params.note,
      },
    });
  }

  const stockQuantity = before.stockQuantity + params.quantity;
  const wasLow = before.lowStockThreshold != null && before.stockQuantity <= before.lowStockThreshold;
  const isLow = before.lowStockThreshold != null && stockQuantity <= before.lowStockThreshold;

  return {
    productId: params.productId,
    productName: before.name,
    stockQuantity,
    lowStockThreshold: before.lowStockThreshold,
    crossedIntoLowStock: params.quantity < 0 && isLow && !wasLow,
    crossedIntoStock: params.quantity > 0 && before.stockQuantity <= 0 && stockQuantity > 0,
  };
}
