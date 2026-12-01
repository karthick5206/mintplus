import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { DashboardSummary } from '../api/types';
import Badge from '../components/Badge';

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="mb-4 text-sm font-semibold text-slate-700">{title}</h2>
      {children}
    </div>
  );
}

function BarList({
  rows,
  formatValue = (v: number) => v.toLocaleString(),
}: {
  rows: { label: string; value: number }[];
  formatValue?: (v: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) {
    return <p className="text-sm text-slate-400">No data yet.</p>;
  }
  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <div key={row.label} className="flex items-center gap-3">
          <span className="w-40 shrink-0 truncate text-xs text-slate-600">{row.label}</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-red-500/80" style={{ width: `${(row.value / max) * 100}%` }} />
          </div>
          <span className="w-20 shrink-0 text-right text-xs font-medium text-slate-700">{formatValue(row.value)}</span>
        </div>
      ))}
    </div>
  );
}

function money(v: number) {
  return `₹${v.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
}

function formatDay(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setSummary(await api.get<DashboardSummary>('admin/dashboard'));
      } catch {
        setError('Failed to load dashboard');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  if (isLoading) {
    return <p className="text-slate-400">Loading…</p>;
  }
  if (error || !summary) {
    return <p className="text-sm text-red-600">{error ?? 'Failed to load dashboard'}</p>;
  }

  const maxSales = Math.max(1, ...summary.salesPerDay.map((d) => d.total));
  const gstLast14Days = summary.salesPerDay.reduce((sum, d) => sum + d.gstTotal, 0);
  const taxInvoiceSplit = summary.gstSplit.find((g) => g.showGst);
  const plainInvoiceSplit = summary.gstSplit.find((g) => !g.showGst);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Dashboard</h1>

      <div
        className={`mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
          summary.gstStatus.enabled ? 'border-green-200 bg-green-50' : 'border-amber-300 bg-amber-50'
        }`}
      >
        <div>
          <p className={`text-sm font-semibold ${summary.gstStatus.enabled ? 'text-green-800' : 'text-amber-800'}`}>
            GST is currently {summary.gstStatus.enabled ? 'ON' : 'OFF'}
            {summary.gstStatus.enabled && summary.gstStatus.gstin ? ` · GSTIN ${summary.gstStatus.gstin}` : ''}
          </p>
          <p className={`mt-0.5 text-xs ${summary.gstStatus.enabled ? 'text-green-700' : 'text-amber-700'}`}>
            {summary.gstStatus.enabled
              ? 'New orders are issued as Tax Invoices with a CGST/SGST/IGST breakdown.'
              : 'New orders are issued as plain Invoices -- no tax breakdown, no GSTIN printed. Switch this on once you\'re GST-registered.'}
            {' · '}
            {taxInvoiceSplit?.count ?? 0} tax invoice{taxInvoiceSplit?.count === 1 ? '' : 's'} ({money(taxInvoiceSplit?.revenue ?? 0)}) ·{' '}
            {plainInvoiceSplit?.count ?? 0} plain invoice{plainInvoiceSplit?.count === 1 ? '' : 's'} ({money(plainInvoiceSplit?.revenue ?? 0)})
          </p>
        </div>
        <Link to="/vendors" className="shrink-0 text-xs font-medium text-slate-600 hover:underline">
          Manage in Vendors →
        </Link>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Registered customers" value={summary.totalCustomers.toLocaleString()} />
        <StatCard label="Total orders" value={summary.totalOrders.toLocaleString()} />
        <StatCard label="Total sales" value={money(summary.totalRevenue)} sub="Excludes cancelled orders" />
        <StatCard
          label="Today's sales"
          value={money(summary.todaySales)}
          sub={`${summary.todayOrderCount} order${summary.todayOrderCount === 1 ? '' : 's'} today`}
        />
        <StatCard label="Average order value" value={money(summary.averageOrderValue)} />
        <StatCard
          label="Cancellation rate"
          value={`${summary.cancellation.rate}%`}
          sub={`${summary.cancellation.cancelledCount} cancelled`}
        />
        <StatCard label="GST collected (14 days)" value={money(gstLast14Days)} />
        <StatCard label="Credit notes issued" value={summary.creditNotes.count.toLocaleString()} sub={money(summary.creditNotes.totalAmount)} />
        <StatCard
          label={`Orders this FY (${summary.currentFinancialYear.label})`}
          value={summary.currentFinancialYear.orderCount.toLocaleString()}
        />
      </div>

      {summary.upiPendingConfirmation.count > 0 && (
        <div className="mb-8 rounded-xl border border-amber-300 bg-amber-50 p-5">
          <h2 className="mb-4 text-sm font-semibold text-amber-900">
            UPI payments awaiting confirmation ({summary.upiPendingConfirmation.count})
          </h2>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-amber-200 text-xs uppercase text-amber-700">
              <tr>
                <th className="py-2 pr-4">Order</th>
                <th className="py-2 pr-4">Customer</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2 pr-4">Placed</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {summary.upiPendingConfirmation.orders.map((order) => (
                <tr key={order.id} className="border-b border-amber-100 last:border-0">
                  <td className="py-2 pr-4 font-mono text-xs text-slate-700">{order.orderNumber ?? order.id.slice(0, 8)}</td>
                  <td className="py-2 pr-4 text-slate-800">{order.customer.name ?? order.customer.email}</td>
                  <td className="py-2 pr-4 font-medium text-slate-800">{money(order.orderAmount)}</td>
                  <td className="py-2 pr-4 text-xs text-slate-500">{new Date(order.createdAt).toLocaleString()}</td>
                  <td className="py-2">
                    <Link to={`/orders?highlight=${order.id}`} className="text-xs font-medium text-red-600 hover:underline">
                      Review →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {summary.lowStockProducts.length > 0 && (
        <div className="mb-8 rounded-xl border border-red-300 bg-red-50 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-red-900">
              Low stock ({summary.lowStockProducts.length})
            </h2>
            <Link to="/products" className="text-xs font-medium text-red-700 hover:underline">
              Manage stock →
            </Link>
          </div>
          <ul className="space-y-1.5 text-sm">
            {summary.lowStockProducts.map((p) => (
              <li key={p.productId} className="flex justify-between text-red-900">
                <span>{p.name}</span>
                <span className="font-medium">
                  {p.stockQuantity} left <span className="text-red-500">(threshold {p.lowStockThreshold})</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mb-8 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-slate-700">Sales per day (last 14 days)</h2>
        <div className="flex items-end gap-2">
          {summary.salesPerDay.map((day) => (
            <div key={day.date} className="flex flex-1 flex-col items-center gap-1">
              <div className="w-full text-center text-[10px] text-slate-400">
                {day.total > 0 ? `₹${Math.round(day.total)}` : ''}
              </div>
              <div className="flex h-28 w-full items-end">
                <div
                  className="w-full rounded-t bg-red-500/80"
                  style={{ height: `${Math.max(2, (day.total / maxSales) * 100)}%` }}
                  title={`₹${day.total.toFixed(2)} · ${day.orderCount} order(s) · ₹${day.gstTotal.toFixed(2)} GST`}
                />
              </div>
              <span className="text-[10px] text-slate-500">{formatDay(day.date)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Order status">
          <BarList rows={summary.orderStatusBreakdown.map((s) => ({ label: s.status, value: s.count }))} />
        </Section>
        <Section title="Payment mode">
          <BarList
            rows={summary.paymentModeBreakdown.map((p) => ({ label: p.mode, value: p.count }))}
            formatValue={(v) => `${v}`}
          />
        </Section>
      </div>

      {summary.cancellation.topReasons.length > 0 && (
        <Section title="Top cancellation reasons">
          <BarList rows={summary.cancellation.topReasons.map((r) => ({ label: r.reason, value: r.count }))} />
        </Section>
      )}

      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Top-selling products">
          {summary.topSellingProducts.length === 0 ? (
            <p className="text-sm text-slate-400">No sales yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-2">Product</th>
                  <th className="py-2 pr-2">Qty sold</th>
                  <th className="py-2">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {summary.topSellingProducts.map((p) => (
                  <tr key={p.productId} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-2 text-slate-800">{p.name}</td>
                    <td className="py-2 pr-2 text-slate-600">{p.quantity}</td>
                    <td className="py-2 font-medium text-slate-800">{money(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>
        <Section title="Products with no sales">
          {summary.slowMovingProducts.length === 0 ? (
            <p className="text-sm text-slate-400">Every active product has sold at least once.</p>
          ) : (
            <ul className="space-y-1.5 text-sm text-slate-700">
              {summary.slowMovingProducts.map((p) => (
                <li key={p.productId}>{p.name}</li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Revenue by category">
        <BarList rows={summary.categoryRevenue.map((c) => ({ label: c.category, value: c.revenue }))} formatValue={money} />
      </Section>

      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Customer segments">
          <div className="flex gap-8">
            <div>
              <p className="text-2xl font-semibold text-slate-900">{summary.customerSegments.newCustomers}</p>
              <p className="text-xs text-slate-500">One-time customers</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-slate-900">{summary.customerSegments.returningCustomers}</p>
              <p className="text-xs text-slate-500">Returning customers (2+ orders)</p>
            </div>
          </div>
        </Section>
        <Section title="Referral program">
          <div className="flex gap-8">
            <div>
              <p className="text-2xl font-semibold text-slate-900">{summary.referral.referredCustomers}</p>
              <p className="text-xs text-slate-500">Signed up via referral</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-slate-900">{summary.referral.totalRewardPointsBalance.toLocaleString()}</p>
              <p className="text-xs text-slate-500">Reward points balance (all customers)</p>
            </div>
          </div>
        </Section>
      </div>

      <Section title="Top customers by spend">
        {summary.topCustomers.length === 0 ? (
          <p className="text-sm text-slate-400">No orders yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-2">Customer</th>
                <th className="py-2">Total spend</th>
              </tr>
            </thead>
            <tbody>
              {summary.topCustomers.map((c) => (
                <tr key={c.customerId} className="border-b border-slate-100 last:border-0">
                  <td className="py-2 pr-2">
                    <div className="font-medium text-slate-800">{c.name ?? '—'}</div>
                    <div className="text-xs text-slate-500">{c.email}</div>
                  </td>
                  <td className="py-2 font-medium text-slate-800">{money(c.totalSpend)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      {summary.wishlistNoPurchase.length > 0 && (
        <Section title="Wishlisted but never purchased">
          <ul className="space-y-1.5 text-sm">
            {summary.wishlistNoPurchase.map((p) => (
              <li key={p.productId} className="flex justify-between text-slate-700">
                <span>{p.name}</span>
                <span className="text-slate-400">{p.wishlistCount} wishlist saves</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Coupon usage">
        <p className="mb-3 text-sm text-slate-600">
          Total discount given: <span className="font-semibold text-slate-900">{money(summary.couponUsage.totalDiscountGiven)}</span>
        </p>
        {summary.couponUsage.topCoupons.length === 0 ? (
          <p className="text-sm text-slate-400">No coupons redeemed yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-2">Code</th>
                <th className="py-2 pr-2">Name</th>
                <th className="py-2 pr-2">Redemptions</th>
                <th className="py-2">Discount given</th>
              </tr>
            </thead>
            <tbody>
              {summary.couponUsage.topCoupons.map((c) => (
                <tr key={c.couponId} className="border-b border-slate-100 last:border-0">
                  <td className="py-2 pr-2 font-mono text-xs text-slate-700">{c.code}</td>
                  <td className="py-2 pr-2 text-slate-800">{c.name}</td>
                  <td className="py-2 pr-2 text-slate-600">{c.redemptions}</td>
                  <td className="py-2 font-medium text-slate-800">{money(c.discountGiven)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      <div className="rounded-xl border border-slate-200 bg-white">
        <h2 className="border-b border-slate-200 px-5 py-4 text-sm font-semibold text-slate-700">Latest orders</h2>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Placed</th>
            </tr>
          </thead>
          <tbody>
            {summary.latestOrders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  No orders yet.
                </td>
              </tr>
            ) : (
              summary.latestOrders.map((order) => (
                <tr key={order.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{order.orderNumber ?? order.id.slice(0, 8)}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{order.customer.name ?? '—'}</div>
                    <div className="text-xs text-slate-500">{order.customer.email}</div>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">₹{order.orderAmount.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <Badge value={order.paymentStatus} /> <span className="text-xs text-slate-500">{order.paymentMode}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge value={order.orderStatus} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{new Date(order.createdAt).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
