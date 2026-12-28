import type { Prisma } from '@prisma/client';
import { toNumber } from '../common/decimal.mapper.js';

/** A seller's delivery rule, as stored on Vendor. When `deliveryRuleEnabled` is false the seller
 * charges per product instead (Product.deliveryCost x quantity), as before. */
export interface VendorDeliveryRule {
  deliveryRuleEnabled: boolean;
  deliveryCharge: Prisma.Decimal | number;
  freeDeliveryAbove: Prisma.Decimal | number | null; // null = never free
  outsideTnCharge: Prisma.Decimal | number;
  minOrderAmount?: Prisma.Decimal | number | null; // null = no minimum
}

export const DELIVERY_RULE_SELECT = {
  deliveryRuleEnabled: true,
  deliveryCharge: true,
  freeDeliveryAbove: true,
  outsideTnCharge: true,
  minOrderAmount: true,
} as const;

/** The seller's minimum order, or null when it has none. */
export function minOrderOf(rule: { minOrderAmount?: Prisma.Decimal | number | null } | null | undefined) {
  if (!rule || rule.minOrderAmount == null) return null;
  const n = toNumber(rule.minOrderAmount);
  return n > 0 ? n : null;
}

function normalize(value: string | null | undefined) {
  return (value ?? '').toLowerCase().replace(/[^a-z]/g, '');
}

/** Whether an address is inside Tamil Nadu. The state field is free text, so it is matched
 * loosely ("Tamil Nadu", "TAMILNADU", "TN"); when it is blank the pincode decides (Tamil Nadu
 * pincodes run 600000-643999). An address with neither is treated as inside Tamil Nadu, which
 * charges the lower in-state rate rather than surprising the customer with the courier rate. */
export function isInsideTamilNadu(address: { state?: string | null; pincode?: string | null } | null | undefined) {
  if (!address) return true;
  const state = normalize(address.state);
  if (state) return state === 'tamilnadu' || state === 'tn';
  const pin = (address.pincode ?? '').replace(/\D/g, '');
  if (pin.length === 6) {
    const n = Number(pin);
    return n >= 600000 && n <= 643999;
  }
  return true;
}

/** Delivery charge for one seller's part of an order. `itemsValue` is what the customer pays for
 * that seller's items (before any coupon); free delivery applies when it is strictly above
 * freeDeliveryAbove, and only inside Tamil Nadu. Outside Tamil Nadu the courier charge applies to
 * every order. */
export function ruleDeliveryCharge(rule: VendorDeliveryRule, itemsValue: number, insideTn: boolean) {
  if (!insideTn) return toNumber(rule.outsideTnCharge);
  const freeAbove = rule.freeDeliveryAbove == null ? null : toNumber(rule.freeDeliveryAbove);
  if (freeAbove != null && itemsValue > freeAbove) return 0;
  return toNumber(rule.deliveryCharge);
}

function rupees(n: number) {
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

/** Short (product card) and long (product page) wording for a seller's rule; null when the seller
 * has no rule, so clients fall back to the per-product delivery cost. */
export function deliveryWording(rule: VendorDeliveryRule | null | undefined) {
  const min = minOrderOf(rule);
  const minText = min != null ? ` Minimum order ${rupees(min)} from this seller.` : '';
  if (!rule || !rule.deliveryRuleEnabled) {
    return { deliveryNote: null, deliveryInfo: minText ? minText.trim() : null };
  }
  const charge = toNumber(rule.deliveryCharge);
  const freeAbove = rule.freeDeliveryAbove == null ? null : toNumber(rule.freeDeliveryAbove);
  const outside = toNumber(rule.outsideTnCharge);
  const inside = charge > 0 ? `${rupees(charge)} delivery in Tamil Nadu` : 'Free delivery in Tamil Nadu';
  const deliveryNote = freeAbove != null && charge > 0
    ? `Free delivery above ${rupees(freeAbove)} in TN`
    : charge > 0 ? `${rupees(charge)} delivery` : 'Free delivery in TN';
  const parts = [inside + (freeAbove != null && charge > 0 ? `, free on orders above ${rupees(freeAbove)} from this seller` : '')];
  parts.push(outside > 0 ? `Outside Tamil Nadu: ${rupees(outside)} courier charge` : 'Free delivery outside Tamil Nadu too');
  return { deliveryNote, deliveryInfo: parts.join('. ') + '.' + minText };
}
