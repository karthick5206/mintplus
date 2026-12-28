import type { Product } from '@prisma/client';
import { toNumber } from '../../common/decimal.mapper.js';

export function toAdminProductResponse(product: Product) {
  return {
    id: product.id,
    vendorId: product.vendorId,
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
    units: product.units,
    hsnCode: product.hsnCode,
    logoUrl: product.logoUrl,
    imageUrls: product.imageUrls,
    isTopSelling: product.isTopSelling,
    isActive: product.isActive,
    approvalStatus: product.approvalStatus,
    approvalNote: product.approvalNote,
    stockQuantity: product.stockQuantity,
    lowStockThreshold: product.lowStockThreshold,
    averageRating: product.averageRating != null ? toNumber(product.averageRating) : null,
    reviewCount: product.reviewCount,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}
