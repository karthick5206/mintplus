import type { Category, Product } from '@prisma/client';
import { toNumber } from '../common/decimal.mapper.js';
import { deliveryWording, minOrderOf, type VendorDeliveryRule } from '../orders/delivery-rule.util.js';

/** What product queries include of the vendor: its name, plus its delivery rule so each product
 * can carry the seller's delivery wording. */
export const PRODUCT_VENDOR_INCLUDE = {
  vendor: {
    select: {
      name: true,
      deliveryRuleEnabled: true,
      deliveryCharge: true,
      freeDeliveryAbove: true,
      outsideTnCharge: true,
      minOrderAmount: true,
    },
  },
} as const;

export function toCategoryResponse(category: Category & { _count?: { products: number } }) {
  return {
    id: category.id,
    vendorId: category.vendorId,
    name: category.name,
    imageUrl: category.imageUrl,
    productCount: category._count?.products ?? 0,
  };
}

export function toProductResponse(product: Product & { vendor?: { name: string } & Partial<VendorDeliveryRule> }) {
  const vendor = product.vendor;
  const wording = deliveryWording(vendor ? (vendor as VendorDeliveryRule) : null);
  return {
    id: product.id,
    vendorId: product.vendorId,
    vendorName: product.vendor?.name ?? null,
    categoryId: product.categoryId,
    name: product.name,
    description: product.description,
    price: toNumber(product.price),
    mrp: toNumber(product.mrp),
    offerAmount: toNumber(product.offerAmount),
    cgst: toNumber(product.cgst),
    sgst: toNumber(product.sgst),
    igst: toNumber(product.igst),
    deliveryCost: toNumber(product.deliveryCost),
    // Seller delivery rule wording (null = no rule; use deliveryCost). deliveryNote is short, for
    // product cards; deliveryInfo is the full rule, for the product page.
    deliveryNote: wording.deliveryNote,
    deliveryInfo: wording.deliveryInfo,
    // The seller's minimum order (its items' total), null = none. Clients block checkout below it.
    minOrderAmount: minOrderOf(vendor as VendorDeliveryRule | undefined),
    units: product.units,
    logoUrl: product.logoUrl,
    imageUrls: product.imageUrls,
    isTopSelling: product.isTopSelling,
    // Exposed as a soft signal only -- never the raw count, since checkout isn't blocked on it
    // and an exact figure (especially a negative one, since stock isn't enforced yet) would be
    // confusing rather than useful to a customer.
    lowStock: product.lowStockThreshold != null && product.stockQuantity <= product.lowStockThreshold,
    outOfStock: product.stockQuantity <= 0,
    averageRating: product.averageRating != null ? toNumber(product.averageRating) : null,
    reviewCount: product.reviewCount,
  };
}
