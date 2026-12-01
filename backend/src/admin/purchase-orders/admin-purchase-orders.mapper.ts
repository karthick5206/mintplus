import type { PurchaseOrder, PurchaseOrderItem, Supplier } from '@prisma/client';
import { toNumber } from '../../common/decimal.mapper.js';

type PurchaseOrderItemWithProduct = PurchaseOrderItem & {
  product: { id: string; name: string; logoUrl: string | null; units: string | null };
};
type PurchaseOrderWithRelations = PurchaseOrder & {
  supplier: Supplier;
  vendor: { id: string; name: string };
  items: PurchaseOrderItemWithProduct[];
};

function toPurchaseOrderItemResponse(item: PurchaseOrderItemWithProduct) {
  return {
    id: item.id,
    productId: item.productId,
    orderedQty: item.orderedQty,
    receivedQty: item.receivedQty,
    costPrice: toNumber(item.costPrice),
    product: item.product,
  };
}

export function toPurchaseOrderResponse(po: PurchaseOrderWithRelations) {
  return {
    id: po.id,
    supplierId: po.supplierId,
    vendorId: po.vendorId,
    status: po.status,
    expectedAt: po.expectedAt,
    note: po.note,
    createdAt: po.createdAt,
    updatedAt: po.updatedAt,
    supplier: po.supplier,
    vendor: po.vendor,
    items: po.items.map(toPurchaseOrderItemResponse),
  };
}
