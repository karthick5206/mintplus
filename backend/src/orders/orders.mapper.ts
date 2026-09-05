import type { Order, OrderItem } from '@prisma/client';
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

export function toOrderResponse(order: Order & { items?: OrderItem[] }) {
  return {
    id: order.id,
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
    orderStatus: order.orderStatus,
    invoiceUrl: order.invoiceUrl,
    cancelReason: order.cancelReason,
    cancelledAt: order.cancelledAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: order.items?.map(toOrderItemResponse) ?? [],
  };
}
