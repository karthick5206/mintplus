import { Injectable } from '@nestjs/common';
import { OrderStatus, ReturnStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toNumber } from '../../common/decimal.mapper.js';
import { computeOrderTotals } from '../../orders/order-totals.util.js';
import { round2 } from '../../invoices/invoice-template.util.js';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function resolveRange(from?: string, to?: string) {
  const toDate = to ? new Date(to) : new Date();
  const fromDate = from ? new Date(from) : new Date(toDate.getTime() - THIRTY_DAYS_MS);
  return { fromDate, toDate };
}

export interface HsnBucket {
  hsnCode: string;
  ratePct: number;
  quantity: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
}

export interface VendorSettlementRow {
  vendorId: string;
  vendorName: string;
  orderCount: number;
  grossSales: number;
  cancelledAmount: number;
  refunds: number;
  netPayable: number;
}

@Injectable()
export class AdminReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** HSN/rate summary of taxable value + CGST/SGST/IGST across every non-cancelled order in the
   * range -- the same shape GSTR-1's HSN summary table needs. Re-derives each order's per-line
   * taxable/tax figures via the same computeOrderTotals() the invoice itself uses (coupon
   * proration and all), so this report always reconciles exactly with what each invoice shows --
   * it's just the same math, summed across orders instead of rendered one at a time. */
  async gstReport(from?: string, to?: string) {
    const { fromDate, toDate } = resolveRange(from, to);
    const orders = await this.prisma.order.findMany({
      where: { createdAt: { gte: fromDate, lte: toDate }, orderStatus: { not: OrderStatus.CANCELLED } },
      include: { items: true },
    });

    const buckets = new Map<string, HsnBucket>();
    for (const order of orders) {
      // Orders placed while this vendor's GST switch was off never had a tax invoice issued for
      // them -- nothing was itemized as CGST/SGST/IGST, so they contribute nothing to a GSTR-1
      // filing. (The total charged still included the tax-inclusive price; there's just no tax
      // breakdown to report for it.)
      if (!order.showGst) continue;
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

      sortedItems.forEach((item, index) => {
        const cgstPct = toNumber(item.cgst);
        const sgstPct = toNumber(item.sgst);
        const igstPct = toNumber(item.igst);
        const ratePct = cgstPct + sgstPct + igstPct;
        const prorated = totals.lines[index];
        const hsnCode = item.hsnCode ?? 'Unspecified';
        const key = `${hsnCode}-${cgstPct}-${sgstPct}-${igstPct}`;
        const bucket = buckets.get(key) ?? { hsnCode, ratePct, quantity: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
        bucket.quantity += item.quantity;
        bucket.taxable = round2(bucket.taxable + prorated.taxableAmount);
        bucket.cgst = round2(bucket.cgst + (ratePct > 0 ? (prorated.taxAmount * cgstPct) / ratePct : 0));
        bucket.sgst = round2(bucket.sgst + (ratePct > 0 ? (prorated.taxAmount * sgstPct) / ratePct : 0));
        bucket.igst = round2(bucket.igst + (ratePct > 0 ? (prorated.taxAmount * igstPct) / ratePct : 0));
        buckets.set(key, bucket);
      });
    }

    const rows = [...buckets.values()].sort((a, b) => a.hsnCode.localeCompare(b.hsnCode));
    const totals = rows.reduce(
      (acc, r) => ({
        taxable: round2(acc.taxable + r.taxable),
        cgst: round2(acc.cgst + r.cgst),
        sgst: round2(acc.sgst + r.sgst),
        igst: round2(acc.igst + r.igst),
      }),
      { taxable: 0, cgst: 0, sgst: 0, igst: 0 },
    );

    return { from: fromDate, to: toDate, orderCount: orders.length, rows, totals };
  }

  /** Revenue for orders placed while GST was switched off -- the GST report above deliberately
   * excludes these (nothing was itemized as tax for them), so without this there's no report at
   * all covering that revenue for your own bookkeeping. */
  async nonGstSalesReport(from?: string, to?: string) {
    const { fromDate, toDate } = resolveRange(from, to);
    const orders = await this.prisma.order.findMany({
      where: { createdAt: { gte: fromDate, lte: toDate }, showGst: false, orderStatus: { not: OrderStatus.CANCELLED } },
      include: { customer: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    const rows = orders.map((o) => ({
      orderId: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customer.name,
      customerEmail: o.customer.email,
      createdAt: o.createdAt,
      orderAmount: toNumber(o.orderAmount),
      deliveryTotal: toNumber(o.deliveryTotal),
    }));
    const totalRevenue = round2(rows.reduce((sum, r) => sum + r.orderAmount, 0));
    return { from: fromDate, to: toDate, orderCount: rows.length, totalRevenue, rows };
  }

  /** Per-vendor sales/returns/net-payable for the range -- what you'd actually settle with each
   * vendor now that orders split by vendor. Gross sales excludes cancelled vendor-order slices;
   * refunds are completed returns' refund amounts against that vendor's slices. */
  async vendorSettlementReport(from?: string, to?: string) {
    const { fromDate, toDate } = resolveRange(from, to);
    const [vendorOrders, returns] = await Promise.all([
      this.prisma.vendorOrder.findMany({
        where: { createdAt: { gte: fromDate, lte: toDate } },
        include: { vendor: { select: { id: true, name: true } } },
      }),
      this.prisma.return.findMany({
        where: { status: ReturnStatus.COMPLETED, createdAt: { gte: fromDate, lte: toDate } },
        include: { vendorOrder: { select: { vendorId: true } } },
      }),
    ]);

    const byVendor = new Map<string, VendorSettlementRow>();
    for (const vo of vendorOrders) {
      const row = byVendor.get(vo.vendorId) ?? {
        vendorId: vo.vendorId,
        vendorName: vo.vendor.name,
        orderCount: 0,
        grossSales: 0,
        cancelledAmount: 0,
        refunds: 0,
        netPayable: 0,
      };
      const total = toNumber(vo.subtotal) + toNumber(vo.gstTotal) + toNumber(vo.deliveryTotal);
      if (vo.status === OrderStatus.CANCELLED) {
        row.cancelledAmount = round2(row.cancelledAmount + total);
      } else {
        row.orderCount += 1;
        row.grossSales = round2(row.grossSales + total);
      }
      byVendor.set(vo.vendorId, row);
    }

    for (const ret of returns) {
      const row = byVendor.get(ret.vendorOrder.vendorId);
      if (row) row.refunds = round2(row.refunds + toNumber(ret.refundAmount));
    }

    for (const row of byVendor.values()) {
      row.netPayable = round2(row.grossSales - row.refunds);
    }

    const rows = [...byVendor.values()].sort((a, b) => b.netPayable - a.netPayable);
    return { from: fromDate, to: toDate, rows };
  }

  /** Current stock x most-recent purchase cost per active product -- a snapshot valuation, not a
   * date-ranged report. A product never purchased through a PO (no cost history) shows a null
   * value rather than a misleading zero. */
  async inventoryValuationReport() {
    const [products, poItems] = await Promise.all([
      this.prisma.product.findMany({
        where: { isActive: true },
        select: { id: true, name: true, stockQuantity: true, vendor: { select: { name: true } } },
        orderBy: { name: 'asc' },
      }),
      this.prisma.purchaseOrderItem.findMany({
        select: { productId: true, costPrice: true, purchaseOrder: { select: { createdAt: true } } },
      }),
    ]);

    const latestCostByProduct = new Map<string, number>();
    const latestDateByProduct = new Map<string, Date>();
    for (const item of poItems) {
      const existing = latestDateByProduct.get(item.productId);
      if (!existing || item.purchaseOrder.createdAt > existing) {
        latestDateByProduct.set(item.productId, item.purchaseOrder.createdAt);
        latestCostByProduct.set(item.productId, toNumber(item.costPrice));
      }
    }

    const rows = products.map((p) => {
      const costPrice = latestCostByProduct.get(p.id) ?? null;
      const value = costPrice != null ? round2(costPrice * p.stockQuantity) : null;
      return { productId: p.id, name: p.name, vendorName: p.vendor.name, stockQuantity: p.stockQuantity, costPrice, value };
    });
    const totalValue = round2(rows.reduce((sum, r) => sum + (r.value ?? 0), 0));
    return { asOf: new Date(), totalValue, rows };
  }

  /** Raw stock-ledger export for the range -- every order/cancellation/purchase/return/manual
   * change that touched stock, optionally scoped to one product. */
  async stockMovements(from?: string, to?: string, productId?: string) {
    const { fromDate, toDate } = resolveRange(from, to);
    const movements = await this.prisma.stockMovement.findMany({
      where: { createdAt: { gte: fromDate, lte: toDate }, ...(productId ? { productId } : {}) },
      include: { product: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return {
      from: fromDate,
      to: toDate,
      rows: movements.map((m) => ({
        id: m.id,
        productId: m.productId,
        productName: m.product.name,
        quantity: m.quantity,
        reason: m.reason,
        referenceType: m.referenceType,
        referenceId: m.referenceId,
        note: m.note,
        createdAt: m.createdAt,
      })),
    };
  }
}
