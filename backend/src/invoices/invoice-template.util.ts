import type { Address, Customer, Order, OrderItem } from '@prisma/client';
import { toNumber } from '../common/decimal.mapper.js';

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

/** Renders the invoice as a standalone HTML fragment -- embeddable in an email or wrapped into a full page. */
export function renderInvoiceFragment(order: InvoiceOrder, business: BusinessInfo): string {
  const isCancelled = order.orderStatus === 'CANCELLED';
  const refundAmount = isCancelled && order.paymentStatus === 'SUCCESS' ? toNumber(order.orderAmount) : 0;

  const itemRows = order.items
    .map((item) => {
      const price = toNumber(item.price);
      const qty = item.quantity;
      const taxable = price * qty;
      const cgstAmt = (taxable * toNumber(item.cgst)) / 100;
      const sgstAmt = (taxable * toNumber(item.sgst)) / 100;
      const igstAmt = (taxable * toNumber(item.igst)) / 100;
      const lineTotal = taxable + cgstAmt + sgstAmt + igstAmt;
      return `
        <tr>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb">${escapeHtml(item.productNameSnapshot)}${item.units ? ` <span style="color:#6b7280">(${escapeHtml(item.units)})</span>` : ''}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:center">${qty}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right">${money(price)}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right">${money(taxable)}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right">${money(cgstAmt)}<br/><span style="color:#6b7280;font-size:11px">${toNumber(item.cgst)}%</span></td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right">${money(sgstAmt)}<br/><span style="color:#6b7280;font-size:11px">${toNumber(item.sgst)}%</span></td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right">${money(igstAmt)}<br/><span style="color:#6b7280;font-size:11px">${toNumber(item.igst)}%</span></td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600">${money(lineTotal)}</td>
        </tr>`;
    })
    .join('');

  const cancelledBanner = isCancelled
    ? `<div style="margin:16px 0;padding:12px 16px;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;color:#991b1b">
        <strong>This order was cancelled${order.cancelledAt ? ` on ${formatDate(order.cancelledAt)}` : ''}.</strong>
        ${order.cancelReason ? `<div>Reason: ${escapeHtml(order.cancelReason)}</div>` : ''}
        <div style="margin-top:6px;font-weight:600">
          Refund amount: ${money(refundAmount)}
          ${refundAmount === 0 ? ' (Cash on delivery -- no payment was collected, so no refund is applicable.)' : ''}
        </div>
      </div>`
    : '';

  return `
    <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#111827;max-width:720px;margin:0 auto">
      <table style="width:100%;margin-bottom:16px">
        <tr>
          <td>
            <div style="font-size:20px;font-weight:700;color:#db261f">${escapeHtml(business.name)}</div>
            ${business.gstin ? `<div style="color:#6b7280;font-size:13px">GSTIN: ${escapeHtml(business.gstin)}</div>` : ''}
            ${business.address ? `<div style="color:#6b7280;font-size:13px">${escapeHtml(business.address)}</div>` : ''}
          </td>
          <td style="text-align:right;vertical-align:top">
            <div style="font-size:18px;font-weight:700">TAX INVOICE</div>
            <div style="color:#6b7280;font-size:13px">Invoice #${order.id.slice(0, 8).toUpperCase()}</div>
            <div style="color:#6b7280;font-size:13px">${formatDate(order.createdAt)}</div>
          </td>
        </tr>
      </table>

      ${cancelledBanner}

      <table style="width:100%;margin-bottom:16px">
        <tr>
          <td style="vertical-align:top;width:50%">
            <div style="font-size:12px;text-transform:uppercase;color:#6b7280;margin-bottom:4px">Billed to</div>
            <div style="font-weight:600">${escapeHtml(order.customer.name ?? order.customer.email)}</div>
            <div style="color:#6b7280;font-size:13px">${escapeHtml(order.customer.email)}</div>
            ${order.customer.gstin ? `<div style="color:#6b7280;font-size:13px">GSTIN: ${escapeHtml(order.customer.gstin)}</div>` : ''}
          </td>
          <td style="vertical-align:top;width:50%">
            <div style="font-size:12px;text-transform:uppercase;color:#6b7280;margin-bottom:4px">Delivery address</div>
            <div style="color:#374151;font-size:13px">${formatAddress(order.address)}</div>
          </td>
        </tr>
      </table>

      <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
        <thead>
          <tr style="background:#f9fafb">
            <th style="padding:8px;text-align:left;font-size:12px;text-transform:uppercase;color:#6b7280">Item</th>
            <th style="padding:8px;text-align:center;font-size:12px;text-transform:uppercase;color:#6b7280">Qty</th>
            <th style="padding:8px;text-align:right;font-size:12px;text-transform:uppercase;color:#6b7280">Rate</th>
            <th style="padding:8px;text-align:right;font-size:12px;text-transform:uppercase;color:#6b7280">Taxable</th>
            <th style="padding:8px;text-align:right;font-size:12px;text-transform:uppercase;color:#6b7280">CGST</th>
            <th style="padding:8px;text-align:right;font-size:12px;text-transform:uppercase;color:#6b7280">SGST</th>
            <th style="padding:8px;text-align:right;font-size:12px;text-transform:uppercase;color:#6b7280">IGST</th>
            <th style="padding:8px;text-align:right;font-size:12px;text-transform:uppercase;color:#6b7280">Total</th>
          </tr>
        </thead>
        <tbody>${itemRows}</tbody>
      </table>

      <table style="width:100%;max-width:320px;margin-left:auto">
        <tr><td style="padding:4px 8px;color:#6b7280">GST total</td><td style="padding:4px 8px;text-align:right">${money(toNumber(order.gstTotal))}</td></tr>
        <tr><td style="padding:4px 8px;color:#6b7280">Delivery</td><td style="padding:4px 8px;text-align:right">${money(toNumber(order.deliveryTotal))}</td></tr>
        ${toNumber(order.couponAmount) > 0 ? `<tr><td style="padding:4px 8px;color:#6b7280">Coupon discount</td><td style="padding:4px 8px;text-align:right">-${money(toNumber(order.couponAmount))}</td></tr>` : ''}
        <tr style="border-top:2px solid #111827">
          <td style="padding:8px;font-weight:700">Grand total</td>
          <td style="padding:8px;text-align:right;font-weight:700">${money(toNumber(order.orderAmount))}</td>
        </tr>
      </table>

      <div style="margin-top:16px;color:#6b7280;font-size:13px">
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
  body { margin: 0; padding: 24px; background: #f3f4f6; }
  .print-bar { max-width: 720px; margin: 0 auto 16px; text-align: right; }
  .print-bar button {
    background: #db261f; color: #fff; border: none; border-radius: 8px;
    padding: 8px 16px; font-size: 14px; cursor: pointer;
  }
  .invoice-card { background: #fff; padding: 32px; border-radius: 12px; max-width: 720px; margin: 0 auto; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
  @media print {
    body { background: #fff; padding: 0; }
    .print-bar { display: none; }
    .invoice-card { box-shadow: none; padding: 0; }
  }
</style>
</head>
<body>
  <div class="print-bar"><button onclick="window.print()">Print / Save as PDF</button></div>
  <div class="invoice-card">${renderInvoiceFragment(order, business)}</div>
</body>
</html>`;
}
