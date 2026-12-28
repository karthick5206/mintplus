/** Line-level inputs needed to compute GST correctly: price/qty determine the taxable value,
 * cgst/sgst/igst are percentages, deliveryCost is per unit (matching the Product model). */
export interface OrderLineInput {
  price: number;
  quantity: number;
  cgst: number;
  sgst: number;
  igst: number;
  deliveryCost: number;
}

export interface ProratedLine {
  lineAmount: number; // price * quantity, before any coupon discount
  discountAllocated: number; // this line's share of the coupon, proportional to its value
  taxableAmount: number; // lineAmount - discountAllocated -- what GST is actually charged on
  taxAmount: number; // taxableAmount * (cgst + sgst + igst) / 100
}

export interface OrderTotals {
  lines: ProratedLine[];
  subtotal: number; // sum of lineAmount, before discount
  couponAmount: number;
  taxableTotal: number; // subtotal - couponAmount, floored at 0
  gstTotal: number; // sum of taxAmount, computed on each line's discounted taxable value
  deliveryTotal: number;
  orderAmount: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * A flat coupon discount is a reduction in taxable value, not a cash-off-the-bill deduction --
 * so it has to be allocated across line items (proportional to each item's share of the
 * pre-discount subtotal) *before* GST is computed, since each item can carry its own tax rate.
 * The last line absorbs any rounding remainder so the allocated shares always sum to exactly
 * couponAmount. Used identically at order-creation time (to compute what's actually charged) and
 * at invoice-render time (to display the same numbers) -- callers must pass `lines` in a stable,
 * consistent order (e.g. sorted by id) so both call sites prorate identically.
 */
export function computeOrderTotals(
  lines: OrderLineInput[],
  couponAmount: number,
  options: { showDelivery: boolean; extraDelivery?: number },
): OrderTotals {
  const subtotal = round2(lines.reduce((sum, line) => sum + line.price * line.quantity, 0));
  const clampedCoupon = Math.min(Math.max(0, couponAmount), subtotal);

  let remaining = clampedCoupon;
  const prorated: ProratedLine[] = lines.map((line, index) => {
    const lineAmount = round2(line.price * line.quantity);
    const isLast = index === lines.length - 1;
    const share = subtotal <= 0
      ? 0
      : isLast
        ? remaining
        : round2((clampedCoupon * lineAmount) / subtotal);
    remaining = round2(remaining - share);

    const taxableAmount = Math.max(0, round2(lineAmount - share));
    const rate = line.cgst + line.sgst + line.igst;
    const taxAmount = round2((taxableAmount * rate) / 100);

    return { lineAmount, discountAllocated: share, taxableAmount, taxAmount };
  });

  const gstTotal = round2(prorated.reduce((sum, line) => sum + line.taxAmount, 0));
  // extraDelivery is the seller-level delivery rule charges (see delivery-rule.util.ts); lines of a
  // seller with a rule carry deliveryCost 0, so nothing is counted twice.
  const deliveryTotal = round2(
    lines.reduce((sum, line) => sum + line.deliveryCost * line.quantity, 0) + (options.extraDelivery ?? 0),
  );
  const taxableTotal = Math.max(0, round2(subtotal - clampedCoupon));
  // GST is always part of what the customer is charged -- a product's price is entered
  // tax-inclusive, so the tax portion is baked into the total regardless of whether a vendor's
  // "show GST" flag is on. That flag only controls whether the invoice itemizes it (see
  // invoice-template.util.ts) -- it must never change the amount actually charged.
  const orderAmount = Math.max(0, round2(taxableTotal + gstTotal + (options.showDelivery ? deliveryTotal : 0)));

  return { lines: prorated, subtotal, couponAmount: clampedCoupon, taxableTotal, gstTotal, deliveryTotal, orderAmount };
}
