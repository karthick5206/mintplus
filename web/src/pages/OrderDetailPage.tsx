import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, resolveImageUrl } from '../api/client';
import type { Order } from '../api/types';
import Badge from '../components/Badge';

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isLoadingInvoice, setIsLoadingInvoice] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.get<Order>(`orders/${id}`).then(setOrder).finally(() => setIsLoading(false));
  }, [id]);

  async function cancelOrder() {
    if (!order || !confirm('Cancel this order?')) return;
    setIsCancelling(true);
    try {
      const updated = await api.patch<Order>(`orders/${order.id}/status`, { orderStatus: 'CANCELLED' });
      setOrder(updated);
    } finally {
      setIsCancelling(false);
    }
  }

  async function viewInvoice() {
    if (!order) return;
    setIsLoadingInvoice(true);
    try {
      const { url } = await api.get<{ url: string }>(`orders/${order.id}/invoice-link`);
      window.open(url, '_blank', 'noopener,noreferrer');
    } finally {
      setIsLoadingInvoice(false);
    }
  }

  if (isLoading) return <p className="py-10 text-center text-slate-400">Loading…</p>;
  if (!order) return <p className="py-10 text-center text-slate-400">Order not found.</p>;

  const canCancel = order.orderStatus === 'PLACED' || order.orderStatus === 'CONFIRMED';

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/orders" className="text-sm text-brand-500 hover:underline">
        ← Back to orders
      </Link>

      <div className="mt-3 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Order {order.id.slice(0, 8)}</h1>
        <Badge value={order.orderStatus} />
      </div>
      <p className="mt-1 text-sm text-slate-500">Placed {new Date(order.createdAt).toLocaleString()}</p>

      {order.orderStatus === 'CANCELLED' && (
        <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {order.cancelReason && <p>{order.cancelReason}</p>}
          <p className="mt-1 font-semibold">
            Refund amount: ₹{(order.paymentStatus === 'SUCCESS' ? order.orderAmount : 0).toFixed(2)}
            {order.paymentStatus !== 'SUCCESS' &&
              ' (Cash on delivery — no payment was collected, so no refund is applicable.)'}
          </p>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {order.items.map((item) => {
          const image = resolveImageUrl(item.productLogo);
          return (
            <div key={item.id} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-3">
              <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-slate-50">
                {image && <img src={image} alt={item.productName} className="h-full w-full object-cover" />}
              </div>
              <div className="flex-1">
                <p className="font-medium text-slate-800">{item.productName}</p>
                <p className="text-xs text-slate-500">
                  Qty {item.quantity} {item.units ? `· ${item.units}` : ''}
                </p>
              </div>
              <p className="font-semibold text-slate-800">₹{(item.price * item.quantity).toFixed(2)}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>GST</span>
            <span>₹{order.gstTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Delivery</span>
            <span>₹{order.deliveryTotal.toFixed(2)}</span>
          </div>
          {order.couponAmount > 0 && (
            <div className="flex justify-between text-green-700">
              <span>Coupon discount</span>
              <span>−₹{order.couponAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
            <span>Total ({order.paymentMode})</span>
            <span>₹{order.orderAmount.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <button
        onClick={viewInvoice}
        disabled={isLoadingInvoice}
        className="mt-4 w-full rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        {isLoadingInvoice ? 'Opening invoice…' : 'View / download invoice'}
      </button>

      {canCancel && (
        <button
          onClick={cancelOrder}
          disabled={isCancelling}
          className="mt-3 text-sm font-medium text-red-600 hover:underline disabled:opacity-50"
        >
          {isCancelling ? 'Cancelling…' : 'Cancel this order'}
        </button>
      )}
    </div>
  );
}
