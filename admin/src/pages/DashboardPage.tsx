import { useEffect, useState } from 'react';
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

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Dashboard</h1>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Registered customers" value={summary.totalCustomers.toLocaleString()} />
        <StatCard label="Total orders" value={summary.totalOrders.toLocaleString()} />
        <StatCard
          label="Total sales"
          value={`₹${summary.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          sub="Excludes cancelled orders"
        />
        <StatCard
          label="Today's sales"
          value={`₹${summary.todaySales.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          sub={`${summary.todayOrderCount} order${summary.todayOrderCount === 1 ? '' : 's'} today`}
        />
      </div>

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
                  title={`₹${day.total.toFixed(2)} · ${day.orderCount} order(s)`}
                />
              </div>
              <span className="text-[10px] text-slate-500">{formatDay(day.date)}</span>
            </div>
          ))}
        </div>
      </div>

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
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{order.id.slice(0, 8)}</td>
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
