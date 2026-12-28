import type { Product } from '../api/types';

export interface MinOrderShortfall {
  vendorId: string;
  vendorName: string;
  minOrderAmount: number;
  itemsValue: number;
}

/** Sellers whose items in the cart come to less than their minimum order (what the customer pays
 * for them, GST included, before any coupon). The server makes the same check and refuses the
 * order, so this is only for showing it early. */
export function cartMinOrderShortfalls(items: { product: Product; quantity: number }[]): MinOrderShortfall[] {
  const byVendor = new Map<string, MinOrderShortfall>();
  for (const { product, quantity } of items) {
    if (!product.minOrderAmount) continue;
    const rate = product.cgst + product.sgst + product.igst;
    const value = product.price * quantity * (1 + rate / 100);
    const entry = byVendor.get(product.vendorId) ?? {
      vendorId: product.vendorId,
      vendorName: product.vendorName ?? 'this seller',
      minOrderAmount: product.minOrderAmount,
      itemsValue: 0,
    };
    entry.itemsValue += value;
    byVendor.set(product.vendorId, entry);
  }
  return [...byVendor.values()].filter((s) => Math.round(s.itemsValue * 100) / 100 < s.minOrderAmount);
}

export function shortfallText(s: MinOrderShortfall, format: (n: number) => string) {
  const more = Math.round((s.minOrderAmount - s.itemsValue) * 100) / 100;
  return `Minimum order from ${s.vendorName} is ${format(s.minOrderAmount)}. Add ${format(more)} more to place your order.`;
}
