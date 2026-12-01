import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { AdminOrder, OrderStatus, Paginated } from '../api/types';
import Badge from '../components/Badge';
import OrderDetailModal from '../components/OrderDetailModal';

const STATUS_OPTIONS: OrderStatus[] = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default function OrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight');

  async function load() {
    setIsLoading(true);
    setError(null);
    try {
      const query = statusFilter ? `?status=${statusFilter}` : '';
      const result = await api.get<Paginated<AdminOrder>>(`admin/orders${query}`);
      setOrders(result.items);
    } catch {
      setError('Failed to load orders');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  // Coming from a deep link (e.g. the dashboard's "Review" action) -- open that order's detail
  // automatically once the list has loaded, then drop the param so a refresh doesn't reopen it.
  useEffect(() => {
    if (!highlightId || isLoading) return;
    const match = orders.find((o) => o.id === highlightId);
    if (match) {
      setSelectedOrder(match);
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete('highlight');
        return next;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightId, isLoading, orders]);

  // Only meaningful for a single-vendor order -- a multi-vendor order's per-vendor status is set
  // from the detail view instead, since there's no single status to pick here.
  async function updateStatus(order: AdminOrder, orderStatus: OrderStatus) {
    const vendorOrder = order.vendorOrders[0];
    if (!vendorOrder) return;
    setUpdatingId(order.id);
    try {
      const updated = await api.patch<AdminOrder>(
        `admin/orders/${order.id}/vendor-orders/${vendorOrder.id}/status`,
        { orderStatus },
      );
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    } catch {
      setError('Failed to update order status');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Orders</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Placed</th>
              <th className="px-4 py-3">Update</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{order.orderNumber ?? order.id.slice(0, 8)}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{order.customer.name ?? '—'}</div>
                    <div className="text-xs text-slate-500">{order.customer.email}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{order.items.length}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">₹{order.orderAmount.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <Badge value={order.paymentStatus} /> <span className="text-xs text-slate-500">{order.paymentMode}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge value={order.orderStatus} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    {order.vendorOrders.length > 1 ? (
                      <span className="text-xs text-slate-400" title="Multiple vendors — update from View / Edit">
                        {order.vendorOrders.length} vendors
                      </span>
                    ) : (
                      <select
                        value={order.orderStatus}
                        disabled={updatingId === order.id}
                        onChange={(e) => updateStatus(order, e.target.value as OrderStatus)}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs disabled:opacity-50"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="text-xs font-medium text-slate-600 hover:underline"
                    >
                      View / Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdated={(updated) => {
            setSelectedOrder(updated);
            setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
          }}
        />
      )}
    </div>
  );
}
