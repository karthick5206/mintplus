import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, resolveImageUrl } from '../api/client';
import type { Order, OrderItem, ReorderResult } from '../api/types';
import { useCart } from '../context/CartContext';
import Badge from '../components/Badge';
import { formatRupees } from '../utils/money';
import { useShowGst } from '../utils/useShowGst';

function OrderItemRow({ item }: { item: OrderItem }) {
  const image = resolveImageUrl(item.productLogo);
  return (
    <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-3">
      <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-slate-50">
        {image && <img src={image} alt={item.productName} className="h-full w-full object-cover" />}
      </div>
      <div className="flex-1">
        <p className="font-medium text-slate-800">{item.productName}</p>
        <p className="text-xs text-slate-500">
          Qty {item.quantity} {item.units ? `· ${item.units}` : ''}
        </p>
      </div>
      <p className="font-semibold text-slate-800">{formatRupees((item.price * item.quantity))}</p>
    </div>
  );
}

export default function OrderDetailPage() {
  const showGst = useShowGst();
  const { id } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isLoadingInvoice, setIsLoadingInvoice] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [reorderNotice, setReorderNotice] = useState<string | null>(null);
  const { add } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    api.get<Order>(`orders/${id}`).then(setOrder).finally(() => setIsLoading(false));
  }, [id]);

  async function buyAgain() {
    if (!order) return;
    setIsReordering(true);
    setReorderNotice(null);
    try {
      const result = await api.get<ReorderResult>(`orders/${order.id}/reorder`);
      result.items.forEach((item) => add(item.product, item.quantity));
      if (result.unavailable.length > 0) {
        setReorderNotice(`Added ${result.items.length} item(s) to cart. No longer available: ${result.unavailable.join(', ')}.`);
      } else {
        navigate('/cart');
      }
    } catch {
      setReorderNotice('Could not reorder this order right now.');
    } finally {
      setIsReordering(false);
    }
  }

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
        <h1 className="text-xl font-bold text-slate-900">Order {order.orderNumber ?? order.id.slice(0, 8)}</h1>
        <Badge value={order.orderStatus} />
      </div>
      <p className="mt-1 text-sm text-slate-500">Placed {new Date(order.createdAt).toLocaleString()}</p>

      {order.orderStatus === 'CANCELLED' && (
        <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {order.cancelReason && <p>{order.cancelReason}</p>}
          <p className="mt-1 font-semibold">
            Refund amount: {formatRupees((order.paymentStatus === 'SUCCESS' ? order.orderAmount : 0))}
            {order.paymentStatus !== 'SUCCESS' &&
              ' (Cash on delivery — no payment was collected, so no refund is applicable.)'}
          </p>
        </div>
      )}

      <div className="mt-6 space-y-5">
        {order.vendorOrders.length > 1 ? (
          order.vendorOrders.map((vendorOrder) => (
            <div key={vendorOrder.id}>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">Sold by {vendorOrder.vendorName ?? 'Vendor'}</p>
                <Badge value={vendorOrder.status} />
              </div>
              <div className="space-y-3">
                {vendorOrder.items.map((item) => (
                  <OrderItemRow key={item.id} item={item} />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="space-y-3">
            {order.items.map((item) => (
              <OrderItemRow key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <div className="space-y-1.5 text-sm">
          {showGst && (
            <div className="flex justify-between text-slate-600">
            <span>GST</span>
            <span>{formatRupees(order.gstTotal)}</span>
          </div>
          )}
          <div className="flex justify-between text-slate-600">
            <span>Delivery</span>
            <span>{formatRupees(order.deliveryTotal)}</span>
          </div>
          {order.couponAmount > 0 && (
            <div className="flex justify-between text-green-700">
              <span>Coupon discount</span>
              <span>−{formatRupees(order.couponAmount)}</span>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
            <span>Total ({order.paymentMode})</span>
            <span>{formatRupees(order.orderAmount)}</span>
          </div>
        </div>
      </div>

      <button
        onClick={buyAgain}
        disabled={isReordering}
        className="mt-4 w-full rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
      >
        {isReordering ? 'Adding to cart…' : 'Buy again'}
      </button>
      {reorderNotice && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{reorderNotice}</p>}

      <button
        onClick={viewInvoice}
        disabled={isLoadingInvoice}
        className="mt-3 w-full rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        {isLoadingInvoice ? 'Opening invoice…' : 'View / download invoice'}
      </button>

      <Link
        to={`/contact-us?orderId=${order.id}`}
        className="mt-3 block text-center text-sm font-medium text-brand-500 hover:underline"
      >
        Need Help?
      </Link>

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
