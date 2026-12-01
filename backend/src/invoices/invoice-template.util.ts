import type { Address, CreditNote, Customer, Order, OrderItem } from '@prisma/client';
import { toNumber } from '../common/decimal.mapper.js';
import { computeOrderTotals } from '../orders/order-totals.util.js';

export interface BusinessInfo {
  name: string;
  gstin: string;
  address: string;
}

export type InvoiceOrder = Order & { items: OrderItem[]; customer: Customer; address: Address; creditNotes?: CreditNote[] };

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatAddress(address: Address): string {
  return [address.houseNo, address.addressLine, address.landmark, address.city, address.state, address.pincode]
    .filter(Boolean)
    .map((part) => escapeHtml(String(part)))
    .join(', ');
}

export function formatDate(date: Date): string {
  return new Date(date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export const money = (value: number) => `Rs ${value.toFixed(2)}`;
export const round2 = (value: number) => Math.round(value * 100) / 100;

/** The order's human-facing business number (e.g. Vibhav_Ord_26_27_20260913_001) -- falls back to
 * the short UUID for orders placed before this numbering scheme existed. */
export function displayOrderNumber(order: Pick<Order, 'id' | 'orderNumber'>): string {
  return order.orderNumber ?? order.id.slice(0, 8).toUpperCase();
}

/** Number of distinct HSN/SAC + rate combinations across an order's items -- more than one means
 * the invoice needs a per-HSN tax table rather than a single blended CGST/SGST/IGST line, and
 * (being wider) needs the printable page turned landscape to fit without shrinking text. */
export function countHsnRateBuckets(order: InvoiceOrder): number {
  const keys = new Set<string>();
  for (const item of order.items) {
    keys.add(`${item.hsnCode ?? ''}-${toNumber(item.cgst)}-${toNumber(item.sgst)}-${toNumber(item.igst)}`);
  }
  return keys.size;
}

/** Renders the invoice as a standalone HTML fragment -- embeddable in an email or wrapped into a full page. */
export function renderInvoiceFragment(order: InvoiceOrder, business: BusinessInfo): string {
  const isCancelled = order.orderStatus === 'CANCELLED';
  const refundAmount = isCancelled && order.paymentStatus === 'SUCCESS' ? toNumber(order.orderAmount) : 0;

  // Sorted by productId to match the exact ordering order-creation used when it prorated any
  // coupon discount across lines -- same input order in, same allocation out, so the invoice
  // always shows precisely what was charged.
  const sortedItems = [...order.items].sort((a, b) => a.productId.localeCompare(b.productId));
  const totals = computeOrderTotals(
    sortedItems.map((item) => ({
      price: toNumber(item.price),
      quantity: item.quantity,
      cgst: toNumber(item.cgst),
      sgst: toNumber(item.sgst),
      igst: toNumber(item.igst),
      deliveryCost: toNumber(item.deliveryCost),
    })),
    toNumber(order.couponAmount),
    { showDelivery: order.showDelivery },
  );
  const hasDiscount = toNumber(order.couponAmount) > 0;

  // Simple item table: Item / HSN-SAC / Qty / Rate / Amount. Tax itself is a per-rate-bucket
  // concept, not a per-item one, so it's broken out into its own summary section below instead
  // of widening every row with three more columns -- but HSN/SAC is per-item and short enough
  // (4-8 digits) to earn its own narrow column without threatening the layout.
  // When this document isn't itemizing GST, every figure printed here -- rate, amount, subtotal,
  // grand total -- must already be tax-inclusive, so a customer adding up the page by hand gets
  // the same number as the grand total. Otherwise "Subtotal" would silently be less than what was
  // actually charged with no line explaining the gap.
  const itemRows = sortedItems
    .map((item, index) => {
      const price = toNumber(item.price);
      const itemRate = toNumber(item.cgst) + toNumber(item.sgst) + toNumber(item.igst);
      const qty = item.quantity;
      const prorated = totals.lines[index];
      const displayRate = order.showGst ? price : round2(price * (1 + itemRate / 100));
      const displayAmount = order.showGst ? prorated.taxableAmount : round2(prorated.taxableAmount + prorated.taxAmount);
      return `
        <tr>
          <td style="padding:7px 8px;border-bottom:1px solid #e5e7eb;word-break:break-word">${escapeHtml(item.productNameSnapshot)}${item.units ? `<br/><span style="color:#6b7280;font-size:11px">${escapeHtml(item.units)}</span>` : ''}</td>
          <td style="padding:7px 8px;border-bottom:1px solid #e5e7eb;text-align:center;color:#6b7280">${item.hsnCode ? escapeHtml(item.hsnCode) : '-'}</td>
          <td style="padding:7px 8px;border-bottom:1px solid #e5e7eb;text-align:center">${qty}</td>
          <td style="padding:7px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${money(displayRate)}</td>
          <td style="padding:7px 8px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600">
            ${money(displayAmount)}
            ${hasDiscount && prorated.discountAllocated > 0 ? `<br/><span style="color:#059669;font-size:11px;font-weight:400">-${money(prorated.discountAllocated)} discount</span>` : ''}
          </td>
        </tr>`;
    })
    .join('');

  // GST breakdown grouped by HSN/SAC + rate -- the same grouping a GST return's HSN summary
  // needs. When every taxed line shares one bucket (the common case), the totals box below just
  // shows plain CGST/SGST/IGST lines; a genuinely mixed order (different HSN codes and/or rates)
  // gets its own per-HSN table instead, since a single blended rate would misrepresent it.
  interface HsnBucket {
    hsnCode: string;
    cgstPct: number;
    sgstPct: number;
    igstPct: number;
    taxable: number;
    cgst: number;
    sgst: number;
    igst: number;
  }
  const hsnBuckets = new Map<string, HsnBucket>();
  sortedItems.forEach((item, index) => {
    const cgstPct = toNumber(item.cgst);
    const sgstPct = toNumber(item.sgst);
    const igstPct = toNumber(item.igst);
    const rate = cgstPct + sgstPct + igstPct;
    const prorated = totals.lines[index];
    const hsnCode = item.hsnCode ?? '';
    const key = `${hsnCode}-${cgstPct}-${sgstPct}-${igstPct}`;
    const bucket = hsnBuckets.get(key) ?? { hsnCode, cgstPct, sgstPct, igstPct, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
    bucket.taxable = round2(bucket.taxable + prorated.taxableAmount);
    bucket.cgst = round2(bucket.cgst + (rate > 0 ? (prorated.taxAmount * cgstPct) / rate : 0));
    bucket.sgst = round2(bucket.sgst + (rate > 0 ? (prorated.taxAmount * sgstPct) / rate : 0));
    bucket.igst = round2(bucket.igst + (rate > 0 ? (prorated.taxAmount * igstPct) / rate : 0));
    hsnBuckets.set(key, bucket);
  });
  const buckets = [...hsnBuckets.values()];
  const showHsnTable = order.showGst && buckets.length > 1;

  const hsnSummaryRows = buckets
    .map(
      (bucket) => `
        <tr>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb">${bucket.hsnCode ? escapeHtml(bucket.hsnCode) : '-'}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${bucket.cgstPct + bucket.sgstPct + bucket.igstPct}%</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${money(bucket.taxable)}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${bucket.cgstPct > 0 ? money(bucket.cgst) : '-'}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${bucket.sgstPct > 0 ? money(bucket.sgst) : '-'}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${bucket.igstPct > 0 ? money(bucket.igst) : '-'}</td>
        </tr>`,
    )
    .join('');

  const gstLabel = (name: string, pct: number) => `${name} (${pct}%)`;
  const singleBucket = buckets.length === 1 ? buckets[0] : null;
  // When this vendor isn't (yet) GST-registered, the taxable/tax split above is purely internal
  // bookkeeping for later -- the printed document must not show a tax breakdown, only what the
  // customer paid. Crucially, order.orderAmount itself never depends on this: same total either way.
  const gstSummaryRows = !order.showGst
    ? ''
    : showHsnTable
      ? `<tr><td style="padding:3px 8px;color:#6b7280">GST total</td><td style="padding:3px 8px;text-align:right">${money(round2(buckets.reduce((sum, b) => sum + b.cgst + b.sgst + b.igst, 0)))}</td></tr>`
      : singleBucket
        ? [
            singleBucket.cgst > 0 ? `<tr><td style="padding:3px 8px;color:#6b7280">${gstLabel('CGST', singleBucket.cgstPct)}</td><td style="padding:3px 8px;text-align:right">${money(singleBucket.cgst)}</td></tr>` : '',
            singleBucket.sgst > 0 ? `<tr><td style="padding:3px 8px;color:#6b7280">${gstLabel('SGST', singleBucket.sgstPct)}</td><td style="padding:3px 8px;text-align:right">${money(singleBucket.sgst)}</td></tr>` : '',
            singleBucket.igst > 0 ? `<tr><td style="padding:3px 8px;color:#6b7280">${gstLabel('IGST', singleBucket.igstPct)}</td><td style="padding:3px 8px;text-align:right">${money(singleBucket.igst)}</td></tr>` : '',
          ].join('')
        : `<tr><td style="padding:3px 8px;color:#6b7280">GST total</td><td style="padding:3px 8px;text-align:right">${money(toNumber(order.gstTotal))}</td></tr>`;

  const cancelledBanner = isCancelled
    ? `<div style="margin:14px 0;padding:10px 14px;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;color:#991b1b;font-size:13px">
        <strong>This order was cancelled${order.cancelledAt ? ` on ${formatDate(order.cancelledAt)}` : ''}.</strong>
        ${order.cancelReason ? `<div>Reason: ${escapeHtml(order.cancelReason)}</div>` : ''}
        <div style="margin-top:6px;font-weight:600">
          Refund amount: ${money(refundAmount)}
          ${refundAmount === 0 ? ' (Cash on delivery -- no payment was collected, so no refund is applicable.)' : ''}
        </div>
      </div>`
    : '';

  // Credit notes never rewrite this invoice's own figures (see order-totals.util.ts comments
  // elsewhere) -- they're just referenced here so a reader knows to also check the linked
  // document(s) for the adjusted amount.
  const creditNotes = order.creditNotes ?? [];
  const creditNoteBanner = creditNotes.length
    ? `<div style="margin:14px 0;padding:10px 14px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;color:#92400e;font-size:13px">
        <strong>${creditNotes.length > 1 ? 'Credit notes issued against this invoice:' : 'A credit note has been issued against this invoice:'}</strong>
        <ul style="margin:6px 0 0;padding-left:18px">
          ${creditNotes
            .map(
              (cn) =>
                `<li>CN-${String(cn.sequenceNo).padStart(6, '0')} &middot; ${formatDate(cn.createdAt)} &middot; ${money(toNumber(cn.totalAdjustment))} &middot; ${escapeHtml(cn.reason)}</li>`,
            )
            .join('')}
        </ul>
      </div>`
    : '';

  return `
    <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#111827;font-size:13px;max-width:100%;box-sizing:border-box">
      <table role="presentation" style="width:100%;margin-bottom:14px;border-collapse:collapse">
        <tr>
          <td style="vertical-align:top">
            <div style="font-size:18px;font-weight:700;color:#db261f">${escapeHtml(business.name)}</div>
            ${order.showGst && business.gstin ? `<div style="color:#6b7280;font-size:12px">GSTIN: ${escapeHtml(business.gstin)}</div>` : ''}
            ${business.address ? `<div style="color:#6b7280;font-size:12px;max-width:280px">${escapeHtml(business.address)}</div>` : ''}
          </td>
          <td style="text-align:right;vertical-align:top">
            <div style="font-size:16px;font-weight:700">${order.showGst ? 'TAX INVOICE' : 'INVOICE'}</div>
            <div style="color:#6b7280;font-size:12px">Invoice #${displayOrderNumber(order)}</div>
            <div style="color:#6b7280;font-size:12px">${formatDate(order.createdAt)}</div>
          </td>
        </tr>
      </table>

      ${cancelledBanner}
      ${creditNoteBanner}

      <table role="presentation" style="width:100%;margin-bottom:14px;border-collapse:collapse">
        <tr>
          <td style="vertical-align:top;width:50%;padding-right:8px">
            <div style="font-size:11px;text-transform:uppercase;color:#6b7280;margin-bottom:4px">Billed to</div>
            <div style="font-weight:600;word-break:break-word">${escapeHtml(order.customer.name ?? order.customer.email)}</div>
            <div style="color:#6b7280;font-size:12px;word-break:break-word">${escapeHtml(order.customer.email)}</div>
            ${order.showGst && order.customer.gstin ? `<div style="color:#6b7280;font-size:12px">GSTIN: ${escapeHtml(order.customer.gstin)}</div>` : ''}
          </td>
          <td style="vertical-align:top;width:50%">
            <div style="font-size:11px;text-transform:uppercase;color:#6b7280;margin-bottom:4px">Delivery address</div>
            <div style="color:#374151;font-size:12px;word-break:break-word">${formatAddress(order.address)}</div>
          </td>
        </tr>
      </table>

      <table role="presentation" style="width:100%;border-collapse:collapse;margin-bottom:12px">
        <thead>
          <tr style="background:#f9fafb">
            <th style="padding:6px 8px;text-align:left;font-size:11px;text-transform:uppercase;color:#6b7280">Item</th>
            <th style="padding:6px 8px;text-align:center;font-size:11px;text-transform:uppercase;color:#6b7280">HSN/SAC</th>
            <th style="padding:6px 8px;text-align:center;font-size:11px;text-transform:uppercase;color:#6b7280">Qty</th>
            <th style="padding:6px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">Rate</th>
            <th style="padding:6px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">Amount</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>

      ${showHsnTable ? `
      <div style="font-size:11px;text-transform:uppercase;color:#6b7280;margin-bottom:4px">Tax summary (by HSN/SAC)</div>
      <table role="presentation" style="width:100%;border-collapse:collapse;margin-bottom:14px">
        <thead>
          <tr style="background:#f9fafb">
            <th style="padding:5px 8px;text-align:left;font-size:11px;text-transform:uppercase;color:#6b7280">HSN/SAC</th>
            <th style="padding:5px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">Rate</th>
            <th style="padding:5px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">Taxable</th>
            <th style="padding:5px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">CGST</th>
            <th style="padding:5px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">SGST</th>
            <th style="padding:5px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">IGST</th>
          </tr>
        </thead>
        <tbody>${hsnSummaryRows}</tbody>
      </table>` : ''}

      <table role="presentation" style="width:100%;max-width:280px;margin-left:auto;border-collapse:collapse">
        <tr><td style="padding:3px 8px;color:#6b7280">${order.showGst ? 'Taxable value' : 'Subtotal'}</td><td style="padding:3px 8px;text-align:right">${money(order.showGst ? totals.taxableTotal : round2(totals.taxableTotal + totals.gstTotal))}</td></tr>
        ${gstSummaryRows}
        <tr><td style="padding:3px 8px;color:#6b7280">Delivery</td><td style="padding:3px 8px;text-align:right">${money(toNumber(order.deliveryTotal))}</td></tr>
        <tr style="border-top:2px solid #111827">
          <td style="padding:6px 8px;font-weight:700">Grand total</td>
          <td style="padding:6px 8px;text-align:right;font-weight:700">${money(toNumber(order.orderAmount))}</td>
        </tr>
      </table>

      <div style="margin-top:14px;color:#6b7280;font-size:12px">
        Payment mode: ${escapeHtml(order.paymentMode)} &middot; Payment status: ${escapeHtml(order.paymentStatus)}
      </div>
    </div>`;
}

/** Full standalone printable HTML document for the token-gated public invoice URL. */
export function renderInvoiceDocument(order: InvoiceOrder, business: BusinessInfo): string {
  // The per-HSN tax table only appears for a genuinely mixed-rate order, and is wider than the
  // rest of the invoice -- rather than shrinking it to fit portrait, turn the printable page
  // (and the on-screen card) landscape whenever that table is present.
  const isLandscape = order.showGst && countHsnRateBuckets(order) > 1;
  const cardMaxWidth = isLandscape ? '980px' : '680px';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Invoice ${displayOrderNumber(order)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 20px 12px; background: #f3f4f6; }
  .print-bar { max-width: ${cardMaxWidth}; margin: 0 auto 12px; text-align: right; }
  .print-bar button {
    background: #db261f; color: #fff; border: none; border-radius: 8px;
    padding: 8px 16px; font-size: 14px; cursor: pointer;
  }
  .invoice-card {
    background: #fff; padding: 20px; border-radius: 12px; max-width: ${cardMaxWidth}; margin: 0 auto;
    box-shadow: 0 1px 3px rgba(0,0,0,0.1); overflow-x: auto;
  }
  @page { size: A4 ${isLandscape ? 'landscape' : 'portrait'}; margin: 12mm; }
  @media print {
    body { background: #fff; padding: 0; }
    .print-bar { display: none; }
    .invoice-card { box-shadow: none; padding: 0; max-width: 100%; overflow-x: visible; }
  }
</style>
</head>
<body>
  <div class="print-bar"><button onclick="window.print()">Print / Save as PDF</button></div>
  <div class="invoice-card">${renderInvoiceFragment(order, business)}</div>
</body>
</html>`;
}
