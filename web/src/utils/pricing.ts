import type { Product } from '../api/types';

/** Total tax rate (CGST + SGST + IGST) applied on top of a product's price. */
export function taxRate(product: Pick<Product, 'cgst' | 'sgst' | 'igst'>): number {
  return product.cgst + product.sgst + product.igst;
}

/** Price including GST, computed from the product's CGST/SGST/IGST percentages. */
export function priceWithTax(product: Pick<Product, 'price' | 'cgst' | 'sgst' | 'igst'>): number {
  return product.price * (1 + taxRate(product) / 100);
}
