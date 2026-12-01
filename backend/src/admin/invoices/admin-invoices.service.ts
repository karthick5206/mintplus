import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ZipArchive } from 'archiver';
import type { Response } from 'express';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toNumber } from '../../common/decimal.mapper.js';
import { InvoiceService } from '../../invoices/invoice.service.js';
import { InvoicePdfService } from '../../invoices/invoice-pdf.service.js';
import { countHsnRateBuckets, escapeHtml, formatDate, money, renderInvoiceDocument } from '../../invoices/invoice-template.util.js';

type InvoiceStatusFilter = 'all' | 'active' | 'cancelled';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/** Keeps a bulk export from turning into an hours-long Puppeteer marathon (or a runaway memory
 * footprint building the zip) if someone picks an enormous date range by mistake. */
const MAX_BULK_PDF_ORDERS = 500;

function resolveRange(from?: string, to?: string) {
  const toDate = to ? new Date(to) : new Date();
  const fromDate = from ? new Date(from) : new Date(toDate.getTime() - THIRTY_DAYS_MS);
  return { fromDate, toDate };
}

function statusWhere(status?: InvoiceStatusFilter): Prisma.OrderWhereInput {
  if (status === 'cancelled') return { orderStatus: 'CANCELLED' };
  if (status === 'active') return { orderStatus: { not: 'CANCELLED' } };
  return {};
}

/** Mirrors the invoice template's own rule (invoice-template.util.ts): COD orders never
 * collected payment up front, so a cancelled COD order has nothing to refund. */
function refundAmount(orderStatus: string, paymentStatus: string, orderAmount: number): number {
  return orderStatus === 'CANCELLED' && paymentStatus === 'SUCCESS' ? orderAmount : 0;
}

@Injectable()
export class AdminInvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly invoiceService: InvoiceService,
    private readonly invoicePdfService: InvoicePdfService,
  ) {}

  async list(from?: string, to?: string, status?: InvoiceStatusFilter) {
    const { fromDate, toDate } = resolveRange(from, to);
    const orders = await this.prisma.order.findMany({
      where: { createdAt: { gte: fromDate, lte: toDate }, ...statusWhere(status) },
      include: { customer: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((order) => {
      const orderAmount = toNumber(order.orderAmount);
      return {
        id: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customer.name,
        customerEmail: order.customer.email,
        createdAt: order.createdAt,
        orderAmount,
        gstTotal: toNumber(order.gstTotal),
        paymentMode: order.paymentMode,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        cancelReason: order.cancelReason,
        cancelledAt: order.cancelledAt,
        refundAmount: refundAmount(order.orderStatus, order.paymentStatus, orderAmount),
      };
    });
  }

  /** Streams a ZIP of one PDF per invoice in the range straight to the response -- built
   * incrementally (not buffered fully in memory first) since a wide date range can mean a lot of
   * PDFs, each rendered one at a time by the shared Puppeteer instance. */
  async bulkPdfZip(from: string | undefined, to: string | undefined, res: Response, status?: InvoiceStatusFilter): Promise<void> {
    const { fromDate, toDate } = resolveRange(from, to);
    const orders = await this.prisma.order.findMany({
      where: { createdAt: { gte: fromDate, lte: toDate }, ...statusWhere(status) },
      include: { items: true, customer: true, address: true, creditNotes: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'asc' },
    });
    if (orders.length === 0) {
      throw new NotFoundException('No invoices found in this date range');
    }
    if (orders.length > MAX_BULK_PDF_ORDERS) {
      throw new BadRequestException(
        `${orders.length} invoices matched -- narrow the date range to ${MAX_BULK_PDF_ORDERS} or fewer at a time`,
      );
    }

    const business = this.invoiceService.businessInfo();
    const rangeLabel = `${fromDate.toISOString().slice(0, 10)}_${toDate.toISOString().slice(0, 10)}`;

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="invoices_${rangeLabel}.zip"`);

    const archive = new ZipArchive({ zlib: { level: 9 } });
    archive.on('error', (error: Error) => res.destroy(error));
    archive.pipe(res);

    for (const order of orders) {
      const html = renderInvoiceDocument(order, business);
      const landscape = order.showGst && countHsnRateBuckets(order) > 1;
      const pdf = await this.invoicePdfService.renderPdf(html, { landscape });
      archive.append(pdf, { name: `${order.orderNumber ?? `invoice_${order.createdAt.toISOString().slice(0, 10)}_${order.id.slice(0, 8)}`}.pdf` });
    }

    await archive.finalize();
  }

  /** One-page printable summary table (not individual invoice documents -- see bulkPdfZip for
   * that) covering every invoice in range, for handing to an accountant or filing alongside the
   * books. Reuses the same Puppeteer renderer the per-order invoices use. */
  async summaryPdf(from: string | undefined, to: string | undefined, status: InvoiceStatusFilter | undefined, res: Response): Promise<void> {
    const rows = await this.list(from, to, status);
    const { fromDate, toDate } = resolveRange(from, to);
    const rangeLabel = `${fromDate.toISOString().slice(0, 10)}_${toDate.toISOString().slice(0, 10)}`;
    const business = this.invoiceService.businessInfo();

    const totalAmount = rows.reduce((sum, r) => sum + r.orderAmount, 0);
    const totalGst = rows.reduce((sum, r) => sum + r.gstTotal, 0);
    const totalRefund = rows.reduce((sum, r) => sum + r.refundAmount, 0);

    const statusLabel = status === 'cancelled' ? 'Cancelled orders' : status === 'active' ? 'Active orders' : 'All orders';

    const bodyRows = rows
      .map(
        (r) => `
        <tr>
          <td style="padding:5px 8px;border-bottom:1px solid #e5e7eb">${escapeHtml(r.orderNumber ?? r.id.slice(0, 8).toUpperCase())}</td>
          <td style="padding:5px 8px;border-bottom:1px solid #e5e7eb">${formatDate(r.createdAt)}</td>
          <td style="padding:5px 8px;border-bottom:1px solid #e5e7eb">${escapeHtml(r.customerName ?? r.customerEmail)}</td>
          <td style="padding:5px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${money(r.orderAmount)}</td>
          <td style="padding:5px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${money(r.gstTotal)}</td>
          <td style="padding:5px 8px;border-bottom:1px solid #e5e7eb">${escapeHtml(r.orderStatus)}</td>
          <td style="padding:5px 8px;border-bottom:1px solid #e5e7eb">${r.cancelReason ? escapeHtml(r.cancelReason) : '-'}</td>
          <td style="padding:5px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${r.refundAmount > 0 ? money(r.refundAmount) : '-'}</td>
        </tr>`,
      )
      .join('');

    const html = `<!doctype html>
<html><head><meta charset="utf-8" /><style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 20px; font-family: -apple-system, Segoe UI, Roboto, sans-serif; color: #111827; font-size: 12px; }
  h1 { font-size: 16px; margin: 0 0 2px; }
  .sub { color: #6b7280; font-size: 12px; margin: 0 0 14px; }
  table { width: 100%; border-collapse: collapse; }
  th { padding: 6px 8px; text-align: left; font-size: 10px; text-transform: uppercase; color: #6b7280; background: #f9fafb; }
</style></head>
<body>
  <h1>${escapeHtml(business.name)} -- Invoice Summary</h1>
  <p class="sub">${statusLabel} &middot; ${fromDate.toLocaleDateString('en-IN')} to ${toDate.toLocaleDateString('en-IN')} &middot; ${rows.length} order(s)</p>
  <table>
    <thead>
      <tr>
        <th>Invoice #</th><th>Date</th><th>Customer</th><th style="text-align:right">Amount</th>
        <th style="text-align:right">GST</th><th>Status</th><th>Cancel reason</th><th style="text-align:right">Refund</th>
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
    <tfoot>
      <tr style="border-top:2px solid #111827;font-weight:700">
        <td colspan="3" style="padding:6px 8px">Total</td>
        <td style="padding:6px 8px;text-align:right">${money(totalAmount)}</td>
        <td style="padding:6px 8px;text-align:right">${money(totalGst)}</td>
        <td colspan="2"></td>
        <td style="padding:6px 8px;text-align:right">${money(totalRefund)}</td>
      </tr>
    </tfoot>
  </table>
</body></html>`;

    const pdf = await this.invoicePdfService.renderPdf(html, { landscape: true });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice_summary_${rangeLabel}.pdf"`);
    res.send(pdf);
  }
}
