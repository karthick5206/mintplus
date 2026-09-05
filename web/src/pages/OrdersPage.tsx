import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Order } from '../api/types';
import Badge from '../components/Badge';

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api.get<Order[]>('orders').then(setOrders).finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <p className="py-10 text-center text-slate-400">Loading…</p>;

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold text-slate-900">Your orders</h1>
      {orders.length === 0 ? (
        <p className="py-10 text-center text-slate-400">No orders yet.</p>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 hover:shadow-sm"
            >
              <div>
                <p className="font-mono text-xs text-slate-500">{order.id.slice(0, 8)}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {order.items.length} item{order.items.length === 1 ? '' : 's'} ·{' '}
                  {new Date(order.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <p className="font-semibold text-slate-800">₹{order.orderAmount.toFixed(2)}</p>
                <Badge value={order.orderStatus} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
