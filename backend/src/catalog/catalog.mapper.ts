import type { Category, Product } from '@prisma/client';
import { toNumber } from '../common/decimal.mapper.js';

export function toCategoryResponse(category: Category & { _count?: { products: number } }) {
  return {
    id: category.id,
    vendorId: category.vendorId,
    name: category.name,
    imageUrl: category.imageUrl,
    productCount: category._count?.products ?? 0,
  };
}

export function toProductResponse(product: Product) {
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
    logoUrl: product.logoUrl,
    imageUrls: product.imageUrls,
    isTopSelling: product.isTopSelling,
  };
}
