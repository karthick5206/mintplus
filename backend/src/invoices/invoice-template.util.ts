import type { Address, Customer, Order, OrderItem } from '@prisma/client';
import { toNumber } from '../common/decimal.mapper.js';
import { computeOrderTotals } from '../orders/order-totals.util.js';

export interface BusinessInfo {
  name: string;
  gstin: string;
  address: string;
}

type InvoiceOrder = Order & { items: OrderItem[]; customer: Customer; address: Address };

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatAddress(address: Address): string {
  return [address.houseNo, address.addressLine, address.landmark, address.city, address.state, address.pincode]
    .filter(Boolean)
    .map((part) => escapeHtml(String(part)))
    .join(', ');
}

function formatDate(date: Date): string {
  return new Date(date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

const money = (value: number) => `Rs ${value.toFixed(2)}`;
const round2 = (value: number) => Math.round(value * 100) / 100;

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
    { showGst: order.showGst, showDelivery: order.showDelivery },
  );
  const hasDiscount = toNumber(order.couponAmount) > 0;

  // Simple item table: Item / Qty / Rate / Amount. Tax is a per-rate-bucket concept, not a
  // per-item one, so it's broken out into its own summary table below instead of widening every
  // row with three more columns.
  const itemRows = sortedItems
    .map((item, index) => {
      const price = toNumber(item.price);
      const qty = item.quantity;
      const prorated = totals.lines[index];
      return `
        <tr>
          <td style="padding:7px 8px;border-bottom:1px solid #e5e7eb;word-break:break-word">${escapeHtml(item.productNameSnapshot)}${item.units ? `<br/><span style="color:#6b7280;font-size:11px">${escapeHtml(item.units)}</span>` : ''}</td>
          <td style="padding:7px 8px;border-bottom:1px solid #e5e7eb;text-align:center">${qty}</td>
          <td style="padding:7px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${money(price)}</td>
          <td style="padding:7px 8px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600">
            ${money(prorated.taxableAmount)}
            ${hasDiscount && prorated.discountAllocated > 0 ? `<br/><span style="color:#059669;font-size:11px;font-weight:400">-${money(prorated.discountAllocated)} discount</span>` : ''}
          </td>
        </tr>`;
    })
    .join('');

  // Tax summary grouped by rate bucket (cgst%/sgst%/igst%) -- the standard "tax summary" section
  // of a GST invoice, and naturally compact since most orders use one or two rate buckets.
  const taxBuckets = new Map<string, { cgstPct: number; sgstPct: number; igstPct: number; taxable: number; cgst: number; sgst: number; igst: number }>();
  sortedItems.forEach((item, index) => {
    const cgstPct = toNumber(item.cgst);
    const sgstPct = toNumber(item.sgst);
    const igstPct = toNumber(item.igst);
    const rate = cgstPct + sgstPct + igstPct;
    const prorated = totals.lines[index];
    const key = `${cgstPct}-${sgstPct}-${igstPct}`;
    const bucket = taxBuckets.get(key) ?? { cgstPct, sgstPct, igstPct, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
    bucket.taxable = round2(bucket.taxable + prorated.taxableAmount);
    bucket.cgst = round2(bucket.cgst + (rate > 0 ? (prorated.taxAmount * cgstPct) / rate : 0));
    bucket.sgst = round2(bucket.sgst + (rate > 0 ? (prorated.taxAmount * sgstPct) / rate : 0));
    bucket.igst = round2(bucket.igst + (rate > 0 ? (prorated.taxAmount * igstPct) / rate : 0));
    taxBuckets.set(key, bucket);
  });

  const taxSummaryRows = [...taxBuckets.values()]
    .map(
      (bucket) => `
        <tr>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb">${bucket.cgstPct + bucket.sgstPct + bucket.igstPct}%</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${money(bucket.taxable)}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${bucket.cgstPct > 0 ? money(bucket.cgst) : '-'}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${bucket.sgstPct > 0 ? money(bucket.sgst) : '-'}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${bucket.igstPct > 0 ? money(bucket.igst) : '-'}</td>
        </tr>`,
    )
    .join('');
  const showTaxSummary = order.showGst && taxBuckets.size > 0;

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

  return `
    <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#111827;font-size:13px;max-width:100%;box-sizing:border-box">
      <table role="presentation" style="width:100%;margin-bottom:14px;border-collapse:collapse">
        <tr>
          <td style="vertical-align:top">
            <div style="font-size:18px;font-weight:700;color:#db261f">${escapeHtml(business.name)}</div>
            ${business.gstin ? `<div style="color:#6b7280;font-size:12px">GSTIN: ${escapeHtml(business.gstin)}</div>` : ''}
            ${business.address ? `<div style="color:#6b7280;font-size:12px;max-width:280px">${escapeHtml(business.address)}</div>` : ''}
          </td>
          <td style="text-align:right;vertical-align:top">
            <div style="font-size:16px;font-weight:700">TAX INVOICE</div>
            <div style="color:#6b7280;font-size:12px">Invoice #${order.id.slice(0, 8).toUpperCase()}</div>
            <div style="color:#6b7280;font-size:12px">${formatDate(order.createdAt)}</div>
          </td>
        </tr>
      </table>

      ${cancelledBanner}

      <table role="presentation" style="width:100%;margin-bottom:14px;border-collapse:collapse">
        <tr>
          <td style="vertical-align:top;width:50%;padding-right:8px">
            <div style="font-size:11px;text-transform:uppercase;color:#6b7280;margin-bottom:4px">Billed to</div>
            <div style="font-weight:600;word-break:break-word">${escapeHtml(order.customer.name ?? order.customer.email)}</div>
            <div style="color:#6b7280;font-size:12px;word-break:break-word">${escapeHtml(order.customer.email)}</div>
            ${order.customer.gstin ? `<div style="color:#6b7280;font-size:12px">GSTIN: ${escapeHtml(order.customer.gstin)}</div>` : ''}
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
            <th style="padding:6px 8px;text-align:center;font-size:11px;text-transform:uppercase;color:#6b7280">Qty</th>
            <th style="padding:6px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">Rate</th>
            <th style="padding:6px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">Amount</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>

      ${showTaxSummary ? `
      <div style="font-size:11px;text-transform:uppercase;color:#6b7280;margin-bottom:4px">Tax summary</div>
      <table role="presentation" style="width:100%;border-collapse:collapse;margin-bottom:14px">
        <thead>
          <tr style="background:#f9fafb">
            <th style="padding:5px 8px;text-align:left;font-size:11px;text-transform:uppercase;color:#6b7280">Rate</th>
            <th style="padding:5px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">Taxable</th>
            <th style="padding:5px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">CGST</th>
            <th style="padding:5px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">SGST</th>
            <th style="padding:5px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#6b7280">IGST</th>
          </tr>
        </thead>
        <tbody>${taxSummaryRows}</tbody>
      </table>` : ''}

      <table role="presentation" style="width:100%;max-width:280px;margin-left:auto;border-collapse:collapse">
        <tr><td style="padding:3px 8px;color:#6b7280">Taxable value</td><td style="padding:3px 8px;text-align:right">${money(totals.taxableTotal)}</td></tr>
        <tr><td style="padding:3px 8px;color:#6b7280">GST total</td><td style="padding:3px 8px;text-align:right">${money(toNumber(order.gstTotal))}</td></tr>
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
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Invoice ${order.id.slice(0, 8).toUpperCase()}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 20px 12px; background: #f3f4f6; }
  .print-bar { max-width: 680px; margin: 0 auto 12px; text-align: right; }
  .print-bar button {
    background: #db261f; color: #fff; border: none; border-radius: 8px;
    padding: 8px 16px; font-size: 14px; cursor: pointer;
  }
  .invoice-card {
    background: #fff; padding: 20px; border-radius: 12px; max-width: 680px; margin: 0 auto;
    box-shadow: 0 1px 3px rgba(0,0,0,0.1); overflow-x: auto;
  }
  @page { size: A4; margin: 12mm; }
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
