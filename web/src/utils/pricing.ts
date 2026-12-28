import type { Product } from '../api/types';

/** Total tax rate (CGST + SGST + IGST) applied on top of a product's price. */
export function taxRate(product: Pick<Product, 'cgst' | 'sgst' | 'igst'>): number {
  return product.cgst + product.sgst + product.igst;
}

/** Price including GST, computed from the product's CGST/SGST/IGST percentages. */
export function priceWithTax(product: Pick<Product, 'price' | 'cgst' | 'sgst' | 'igst'>): number {
  return product.price * (1 + taxRate(product) / 100);
}

/**
 * What a shopper pays for one unit (GST included), the MRP to compare with, and the saving.
 * MRP in India is tax-inclusive, so the comparison uses the GST-inclusive price; comparing against
 * the pre-tax price overstates every discount. Same rule as the app's ProductCard.kt.
 */
export function shopperPrice(product: Pick<Product, 'price' | 'mrp' | 'cgst' | 'sgst' | 'igst'>) {
  const pay = priceWithTax(product);
  const saving = product.mrp - pay;
  if (product.mrp > 0 && saving >= 0.5) {
    return { pay, mrp: product.mrp as number | null, savePercent: Math.round((saving / product.mrp) * 100), saveAmount: saving };
  }
  return { pay, mrp: null as number | null, savePercent: 0, saveAmount: 0 };
}
