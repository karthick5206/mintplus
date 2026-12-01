import { useState } from 'react';
import { api } from '../api/client';
import type {
  GstReport,
  InventoryValuationReport,
  NonGstSalesReport,
  StockMovementReport,
  VendorSettlementReport,
} from '../api/types';
import { downloadCsv } from '../utils/csv';

type Tab = 'gst' | 'non-gst' | 'vendor' | 'inventory' | 'movements';

const TABS: { id: Tab; label: string }[] = [
  { id: 'gst', label: 'GST report' },
  { id: 'non-gst', label: 'Non-GST sales' },
  { id: 'vendor', label: 'Vendor settlement' },
  { id: 'inventory', label: 'Inventory valuation' },
  { id: 'movements', label: 'Stock movements' },
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function thirtyDaysAgoIso() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

function money(v: number) {
  return `₹${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function ReportsPage() {
  const [tab, setTab] = useState<Tab>('gst');
  const [from, setFrom] = useState(thirtyDaysAgoIso());
  const [to, setTo] = useState(todayIso());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [gst, setGst] = useState<GstReport | null>(null);
  const [nonGst, setNonGst] = useState<NonGstSalesReport | null>(null);
  const [vendor, setVendor] = useState<VendorSettlementReport | null>(null);
  const [inventory, setInventory] = useState<InventoryValuationReport | null>(null);
  const [movements, setMovements] = useState<StockMovementReport | null>(null);

  async function runReport() {
    setIsLoading(true);
    setError(null);
    try {
      const range = `?from=${from}&to=${to}`;
      if (tab === 'gst') setGst(await api.get<GstReport>(`admin/reports/gst${range}`));
      else if (tab === 'non-gst') setNonGst(await api.get<NonGstSalesReport>(`admin/reports/non-gst-sales${range}`));
      else if (tab === 'vendor') setVendor(await api.get<VendorSettlementReport>(`admin/reports/vendor-settlement${range}`));
      else if (tab === 'inventory') setInventory(await api.get<InventoryValuationReport>('admin/reports/inventory-valuation'));
      else setMovements(await api.get<StockMovementReport>(`admin/reports/stock-movements${range}`));
    } catch {
      setError('Failed to load report');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Reports</h1>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              tab === t.id ? 'bg-red-600 text-white' : 'border border-slate-300 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        {tab !== 'inventory' && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">From</label>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">To</label>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
          </>
        )}
        <button
          onClick={runReport}
          disabled={isLoading}
          className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
        >
          {isLoading ? 'Running…' : 'Run report'}
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {tab === 'gst' && gst && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-slate-500">{gst.orderCount} order(s) in range</p>
            <button
              onClick={() =>
                downloadCsv(
                  `gst-report_${from}_${to}.csv`,
                  gst.rows.map((r) => ({
                    'HSN/SAC': r.hsnCode,
                    'Rate %': r.ratePct,
                    Quantity: r.quantity,
                    'Taxable value': r.taxable,
                    CGST: r.cgst,
                    SGST: r.sgst,
                    IGST: r.igst,
                  })),
                )
              }
              disabled={gst.rows.length === 0}
              className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
            >
              Export CSV
            </button>
          </div>
          {gst.rows.length === 0 ? (
            <p className="text-sm text-slate-400">No orders in this range.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-2">HSN/SAC</th>
                  <th className="py-2 pr-2">Rate</th>
                  <th className="py-2 pr-2">Qty</th>
                  <th className="py-2 pr-2">Taxable value</th>
                  <th className="py-2 pr-2">CGST</th>
                  <th className="py-2 pr-2">SGST</th>
                  <th className="py-2">IGST</th>
                </tr>
              </thead>
              <tbody>
                {gst.rows.map((r, i) => (
                  <tr key={i} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-2 font-mono text-xs text-slate-700">{r.hsnCode}</td>
                    <td className="py-2 pr-2">{r.ratePct}%</td>
                    <td className="py-2 pr-2">{r.quantity}</td>
                    <td className="py-2 pr-2">{money(r.taxable)}</td>
                    <td className="py-2 pr-2">{money(r.cgst)}</td>
                    <td className="py-2 pr-2">{money(r.sgst)}</td>
                    <td className="py-2">{money(r.igst)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 font-semibold text-slate-900">
                  <td className="py-2 pr-2" colSpan={3}>
                    Total
                  </td>
                  <td className="py-2 pr-2">{money(gst.totals.taxable)}</td>
                  <td className="py-2 pr-2">{money(gst.totals.cgst)}</td>
                  <td className="py-2 pr-2">{money(gst.totals.sgst)}</td>
                  <td className="py-2">{money(gst.totals.igst)}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      )}

      {tab === 'non-gst' && nonGst && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              {nonGst.orderCount} order(s) placed while GST was off · Total revenue:{' '}
              <span className="font-semibold text-slate-900">{money(nonGst.totalRevenue)}</span>
            </p>
            <button
              onClick={() =>
                downloadCsv(
                  `non-gst-sales_${from}_${to}.csv`,
                  nonGst.rows.map((r) => ({
                    'Order #': r.orderNumber ?? r.orderId.slice(0, 8).toUpperCase(),
                    Date: r.createdAt,
                    Customer: r.customerName ?? '',
                    Email: r.customerEmail,
                    Amount: r.orderAmount,
                    Delivery: r.deliveryTotal,
                  })),
                )
              }
              disabled={nonGst.rows.length === 0}
              className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
            >
              Export CSV
            </button>
          </div>
          {nonGst.rows.length === 0 ? (
            <p className="text-sm text-slate-400">No non-GST orders in this range.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-2">Order #</th>
                  <th className="py-2 pr-2">Date</th>
                  <th className="py-2 pr-2">Customer</th>
                  <th className="py-2">Amount</th>
                </tr>
              </thead>
              <tbody>
                {nonGst.rows.map((r) => (
                  <tr key={r.orderId} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-2 font-mono text-xs text-slate-700">{r.orderNumber ?? r.orderId.slice(0, 8).toUpperCase()}</td>
                    <td className="py-2 pr-2 text-xs text-slate-500">{new Date(r.createdAt).toLocaleDateString()}</td>
                    <td className="py-2 pr-2 text-slate-800">{r.customerName ?? r.customerEmail}</td>
                    <td className="py-2 font-medium text-slate-900">{money(r.orderAmount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 font-semibold text-slate-900">
                  <td className="py-2 pr-2" colSpan={3}>
                    Total
                  </td>
                  <td className="py-2">{money(nonGst.totalRevenue)}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      )}

      {tab === 'vendor' && vendor && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex justify-end">
            <button
              onClick={() =>
                downloadCsv(
                  `vendor-settlement_${from}_${to}.csv`,
                  vendor.rows.map((r) => ({
                    Vendor: r.vendorName,
                    Orders: r.orderCount,
                    'Gross sales': r.grossSales,
                    Cancelled: r.cancelledAmount,
                    Refunds: r.refunds,
                    'Net payable': r.netPayable,
                  })),
                )
              }
              disabled={vendor.rows.length === 0}
              className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
            >
              Export CSV
            </button>
          </div>
          {vendor.rows.length === 0 ? (
            <p className="text-sm text-slate-400">No vendor orders in this range.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-2">Vendor</th>
                  <th className="py-2 pr-2">Orders</th>
                  <th className="py-2 pr-2">Gross sales</th>
                  <th className="py-2 pr-2">Cancelled</th>
                  <th className="py-2 pr-2">Refunds</th>
                  <th className="py-2">Net payable</th>
                </tr>
              </thead>
              <tbody>
                {vendor.rows.map((r) => (
                  <tr key={r.vendorId} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-2 font-medium text-slate-800">{r.vendorName}</td>
                    <td className="py-2 pr-2">{r.orderCount}</td>
                    <td className="py-2 pr-2">{money(r.grossSales)}</td>
                    <td className="py-2 pr-2 text-slate-500">{money(r.cancelledAmount)}</td>
                    <td className="py-2 pr-2 text-red-600">{money(r.refunds)}</td>
                    <td className="py-2 font-semibold text-slate-900">{money(r.netPayable)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'inventory' && inventory && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              As of {new Date(inventory.asOf).toLocaleString()} · Total value: <span className="font-semibold text-slate-900">{money(inventory.totalValue)}</span>
            </p>
            <button
              onClick={() =>
                downloadCsv(
                  `inventory-valuation_${todayIso()}.csv`,
                  inventory.rows.map((r) => ({
                    Product: r.name,
                    Vendor: r.vendorName,
                    Stock: r.stockQuantity,
                    'Cost price': r.costPrice ?? '',
                    Value: r.value ?? '',
                  })),
                )
              }
              disabled={inventory.rows.length === 0}
              className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
            >
              Export CSV
            </button>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-2">Product</th>
                <th className="py-2 pr-2">Vendor</th>
                <th className="py-2 pr-2">Stock</th>
                <th className="py-2 pr-2">Cost price</th>
                <th className="py-2">Value</th>
              </tr>
            </thead>
            <tbody>
              {inventory.rows.map((r) => (
                <tr key={r.productId} className="border-b border-slate-100 last:border-0">
                  <td className="py-2 pr-2 font-medium text-slate-800">{r.name}</td>
                  <td className="py-2 pr-2 text-slate-600">{r.vendorName}</td>
                  <td className={`py-2 pr-2 ${r.stockQuantity <= 0 ? 'text-red-600' : ''}`}>{r.stockQuantity}</td>
                  <td className="py-2 pr-2">{r.costPrice != null ? money(r.costPrice) : '—'}</td>
                  <td className="py-2 font-medium">{r.value != null ? money(r.value) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'movements' && movements && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex justify-end">
            <button
              onClick={() =>
                downloadCsv(
                  `stock-movements_${from}_${to}.csv`,
                  movements.rows.map((r) => ({
                    Date: r.createdAt,
                    Product: r.productName,
                    Quantity: r.quantity,
                    Reason: r.reason,
                    Reference: `${r.referenceType ?? ''} ${r.referenceId ?? ''}`.trim(),
                    Note: r.note ?? '',
                  })),
                )
              }
              disabled={movements.rows.length === 0}
              className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
            >
              Export CSV
            </button>
          </div>
          {movements.rows.length === 0 ? (
            <p className="text-sm text-slate-400">No stock movements in this range.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-2">Date</th>
                  <th className="py-2 pr-2">Product</th>
                  <th className="py-2 pr-2">Qty</th>
                  <th className="py-2 pr-2">Reason</th>
                  <th className="py-2">Note</th>
                </tr>
              </thead>
              <tbody>
                {movements.rows.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-2 text-xs text-slate-500">{new Date(r.createdAt).toLocaleString()}</td>
                    <td className="py-2 pr-2 text-slate-800">{r.productName}</td>
                    <td className={`py-2 pr-2 font-medium ${r.quantity < 0 ? 'text-red-600' : 'text-green-700'}`}>
                      {r.quantity > 0 ? `+${r.quantity}` : r.quantity}
                    </td>
                    <td className="py-2 pr-2 text-xs text-slate-500">{r.reason.replace('_', ' ')}</td>
                    <td className="py-2 text-xs text-slate-500">{r.note ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
