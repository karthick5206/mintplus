import type { Return, ReturnItem, OrderItem, VendorOrder } from '@prisma/client';
import { toNumber } from '../../common/decimal.mapper.js';
import { toOrderItemResponse } from '../../orders/orders.mapper.js';

type ReturnItemWithOrderItem = ReturnItem & { orderItem: OrderItem };
type VendorOrderWithVendor = VendorOrder & { vendor: { id: string; name: string } };
type ReturnWithRelations = Return & {
  items: ReturnItemWithOrderItem[];
  vendorOrder: VendorOrderWithVendor;
  order: { id: string; customer: { id: string; name: string | null; email: string } };
};

function toReturnItemResponse(item: ReturnItemWithOrderItem) {
  return {
    id: item.id,
    orderItemId: item.orderItemId,
    quantity: item.quantity,
    restock: item.restock,
    orderItem: toOrderItemResponse(item.orderItem),
  };
}

export function toReturnResponse(ret: ReturnWithRelations) {
  return {
    id: ret.id,
    orderId: ret.orderId,
    vendorOrderId: ret.vendorOrderId,
    status: ret.status,
    reason: ret.reason,
    refundAmount: toNumber(ret.refundAmount),
    creditNoteId: ret.creditNoteId,
    createdAt: ret.createdAt,
    updatedAt: ret.updatedAt,
    items: ret.items.map(toReturnItemResponse),
    vendorOrder: { id: ret.vendorOrder.id, vendor: ret.vendorOrder.vendor },
    order: ret.order,
  };
}
