import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { Order, ReorderResult } from '../api/types';
import { useCart } from '../context/CartContext';
import Badge from '../components/Badge';
import { formatRupees } from '../utils/money';

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { add } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    api.get<Order[]>('orders').then(setOrders).finally(() => setIsLoading(false));
  }, []);

  async function buyAgain(orderId: string) {
    setReorderingId(orderId);
    setNotice(null);
    try {
      const result = await api.get<ReorderResult>(`orders/${orderId}/reorder`);
      result.items.forEach((item) => add(item.product, item.quantity));
      if (result.unavailable.length > 0) {
        setNotice(`Added ${result.items.length} item(s) to cart. No longer available: ${result.unavailable.join(', ')}.`);
      } else {
        navigate('/cart');
      }
    } catch {
      setNotice('Could not reorder this order right now.');
    } finally {
      setReorderingId(null);
    }
  }

  if (isLoading) return <p className="py-10 text-center text-slate-400">Loading…</p>;

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold text-slate-900">Your orders</h1>
      {notice && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}
      {orders.length === 0 ? (
        <p className="py-10 text-center text-slate-400">No orders yet.</p>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order.id} className="rounded-xl border border-slate-200 bg-white p-4 hover:shadow-sm">
              <Link to={`/orders/${order.id}`} className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-xs text-slate-500">{order.orderNumber ?? order.id.slice(0, 8)}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {order.items.length} item{order.items.length === 1 ? '' : 's'} ·{' '}
                    {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="font-semibold text-slate-800">{formatRupees(order.orderAmount)}</p>
                  <Badge value={order.orderStatus} />
                </div>
              </Link>
              <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                <button
                  onClick={() => buyAgain(order.id)}
                  disabled={reorderingId === order.id}
                  className="text-xs font-medium text-brand-500 hover:underline disabled:opacity-50"
                >
                  {reorderingId === order.id ? 'Adding to cart…' : 'Buy again'}
                </button>
                <Link to={`/contact-us?orderId=${order.id}`} className="text-xs font-medium text-brand-500 hover:underline">
                  Need Help?
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
