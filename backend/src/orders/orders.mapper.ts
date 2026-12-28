import type { Order, OrderItem, VendorOrder } from '@prisma/client';
import { toNumber } from '../common/decimal.mapper.js';

export function toOrderItemResponse(item: OrderItem) {
  return {
    id: item.id,
    productId: item.productId,
    productName: item.productNameSnapshot,
    productLogo: item.productLogoSnapshot,
    cgst: toNumber(item.cgst),
    sgst: toNumber(item.sgst),
    igst: toNumber(item.igst),
    units: item.units,
    quantity: item.quantity,
    price: toNumber(item.price),
    mrp: toNumber(item.mrp),
    offerAmount: toNumber(item.offerAmount),
    deliveryCost: toNumber(item.deliveryCost),
  };
}

type VendorOrderWithRelations = VendorOrder & {
  items?: OrderItem[];
  vendor?: { id: string; name: string } | null;
};

export function toVendorOrderResponse(vendorOrder: VendorOrderWithRelations) {
  return {
    id: vendorOrder.id,
    vendorId: vendorOrder.vendorId,
    vendorName: vendorOrder.vendor?.name ?? null,
    status: vendorOrder.status,
    subtotal: toNumber(vendorOrder.subtotal),
    gstTotal: toNumber(vendorOrder.gstTotal),
    deliveryTotal: toNumber(vendorOrder.deliveryTotal),
    cancelReason: vendorOrder.cancelReason,
    cancelledAt: vendorOrder.cancelledAt,
    refundedAmount: vendorOrder.refundedAmount == null ? null : toNumber(vendorOrder.refundedAmount),
    refundedAt: vendorOrder.refundedAt,
    refundNote: vendorOrder.refundNote,
    createdAt: vendorOrder.createdAt,
    updatedAt: vendorOrder.updatedAt,
    items: vendorOrder.items?.map(toOrderItemResponse) ?? [],
  };
}

export function toOrderResponse(order: Order & { items?: OrderItem[]; vendorOrders?: VendorOrderWithRelations[] }) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    addressId: order.addressId,
    paymentMode: order.paymentMode,
    orderAmount: toNumber(order.orderAmount),
    gstTotal: toNumber(order.gstTotal),
    deliveryTotal: toNumber(order.deliveryTotal),
    showGst: order.showGst,
    showDelivery: order.showDelivery,
    rewardsUsed: toNumber(order.rewardsUsed),
    couponAmount: toNumber(order.couponAmount),
    paymentStatus: order.paymentStatus,
    paymentRef: order.paymentRef,
    orderStatus: order.orderStatus,
    invoiceUrl: order.invoiceUrl,
    cancelReason: order.cancelReason,
    cancelledAt: order.cancelledAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: order.items?.map(toOrderItemResponse) ?? [],
    vendorOrders: order.vendorOrders?.map(toVendorOrderResponse),
  };
}
