import type { Address, CreditNote, Customer, Order } from '@prisma/client';
import { toNumber } from '../common/decimal.mapper.js';
import type { BusinessInfo } from './invoice-template.util.js';
import { displayOrderNumber, escapeHtml, formatAddress, formatDate, money, round2 } from './invoice-template.util.js';

type CreditNoteWithOrder = CreditNote & { order: Order & { customer: Customer; address: Address } };

/** Formats a credit note's internal sequence number into the human-facing document number a GST
 * credit note is required to carry -- e.g. sequenceNo 7 -> "CN-000007". */
export function formatCreditNoteNumber(sequenceNo: number): string {
  return `CN-${String(sequenceNo).padStart(6, '0')}`;
}

/** Renders a credit note as a standalone HTML fragment, matching the tax invoice's visual style
 * so the two read as one document family. Per GST Rule 53, a credit note must reference the
 * original invoice, carry its own sequential number, and show the taxable value and CGST/SGST/
 * IGST amounts being credited -- all shown here rather than rewriting the original invoice. */
export function renderCreditNoteFragment(creditNote: CreditNoteWithOrder, business: BusinessInfo): string {
  const order = creditNote.order;
  const totalAdjustment = toNumber(creditNote.totalAdjustment);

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
            <div style="font-size:16px;font-weight:700">CREDIT NOTE</div>
            <div style="color:#6b7280;font-size:12px">Credit note #${formatCreditNoteNumber(creditNote.sequenceNo)}</div>
            <div style="color:#6b7280;font-size:12px">${formatDate(creditNote.createdAt)}</div>
          </td>
        </tr>
      </table>

      <div style="margin:0 0 14px;padding:10px 14px;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;color:#991b1b;font-size:13px">
        Issued against Tax Invoice #${displayOrderNumber(order)} dated ${formatDate(order.createdAt)}.
      </div>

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

      <div style="font-size:11px;text-transform:uppercase;color:#6b7280;margin-bottom:4px">Reason</div>
      <div style="margin-bottom:14px;color:#374151">${escapeHtml(creditNote.reason)}</div>

      <table role="presentation" style="width:100%;max-width:320px;margin-left:auto;border-collapse:collapse">
        ${order.showGst ? `<tr><td style="padding:3px 8px;color:#6b7280">Taxable value credited</td><td style="padding:3px 8px;text-align:right">${money(toNumber(creditNote.taxableAdjustment))}</td></tr>` : ''}
        ${order.showGst && toNumber(creditNote.cgstAdjustment) > 0 ? `<tr><td style="padding:3px 8px;color:#6b7280">CGST credited</td><td style="padding:3px 8px;text-align:right">${money(toNumber(creditNote.cgstAdjustment))}</td></tr>` : ''}
        ${order.showGst && toNumber(creditNote.sgstAdjustment) > 0 ? `<tr><td style="padding:3px 8px;color:#6b7280">SGST credited</td><td style="padding:3px 8px;text-align:right">${money(toNumber(creditNote.sgstAdjustment))}</td></tr>` : ''}
        ${order.showGst && toNumber(creditNote.igstAdjustment) > 0 ? `<tr><td style="padding:3px 8px;color:#6b7280">IGST credited</td><td style="padding:3px 8px;text-align:right">${money(toNumber(creditNote.igstAdjustment))}</td></tr>` : ''}
        <tr style="border-top:2px solid #111827">
          <td style="padding:6px 8px;font-weight:700">Total credit</td>
          <td style="padding:6px 8px;text-align:right;font-weight:700">${money(round2(totalAdjustment))}</td>
        </tr>
      </table>
    </div>`;
}

/** Full standalone printable HTML document for the token-gated public credit note URL. */
export function renderCreditNoteDocument(creditNote: CreditNoteWithOrder, business: BusinessInfo): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Credit Note ${formatCreditNoteNumber(creditNote.sequenceNo)}</title>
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
  @page { size: A4 portrait; margin: 12mm; }
  @media print {
    body { background: #fff; padding: 0; }
    .print-bar { display: none; }
    .invoice-card { box-shadow: none; padding: 0; max-width: 100%; overflow-x: visible; }
  }
</style>
</head>
<body>
  <div class="print-bar"><button onclick="window.print()">Print / Save as PDF</button></div>
  <div class="invoice-card">${renderCreditNoteFragment(creditNote, business)}</div>
</body>
</html>`;
}
