import { useEffect, useState } from 'react';
import { ApiError, resolveImageUrl } from '../../api/client';
import { sellerApi, type SellerOrder } from '../../api/sellerClient';
import type { Paginated } from '../../api/types';

const TABS: [SellerOrder['status'] | '', string][] = [
  ['', 'All'],
  ['PLACED', 'New'],
  ['CONFIRMED', 'Accepted'],
  ['SHIPPED', 'Shipped'],
  ['DELIVERED', 'Delivered'],
  ['CANCELLED', 'Cancelled'],
];
const STATUS_TEXT: Record<SellerOrder['status'], [string, string]> = {
  PLACED: ['New', 'bg-blue-50 text-blue-700'],
  CONFIRMED: ['Accepted', 'bg-indigo-50 text-indigo-700'],
  SHIPPED: ['Shipped', 'bg-amber-50 text-amber-700'],
  DELIVERED: ['Delivered', 'bg-green-50 text-green-700'],
  CANCELLED: ['Cancelled', 'bg-red-50 text-red-700'],
};
const NEXT: Partial<Record<SellerOrder['status'], [SellerOrder['status'], string]>> = {
  PLACED: ['CONFIRMED', 'Accept order'],
  CONFIRMED: ['SHIPPED', 'Mark as shipped'],
  SHIPPED: ['DELIVERED', 'Mark as delivered'],
};
const rupees = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function SellerOrdersPage() {
  const [tab, setTab] = useState<SellerOrder['status'] | ''>('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<SellerOrder> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load(t = tab, p = page) {
    try {
      setData(await sellerApi.get<Paginated<SellerOrder>>(`orders?page=${p}&limit=20${t ? `&status=${t}` : ''}`));
    } catch {
      setError('Could not load orders');
    }
  }

  useEffect(() => {
    load(tab, page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page]);

  async function advance(o: SellerOrder) {
    const next = NEXT[o.status];
    if (!next) return;
    if (!confirm(`${next[1]} for order ${o.orderNumber}? The customer will be notified.`)) return;
    setBusyId(o.id);
    setError(null);
    try {
      await sellerApi.patch(`orders/${o.id}/status`, { status: next[0] });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the order');
    } finally {
      setBusyId(null);
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold text-slate-900">Orders</h1>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {TABS.map(([key, text]) => (
          <button
            key={key || 'all'}
            onClick={() => {
              setTab(key);
              setPage(1);
            }}
            className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${
              tab === key ? 'border-red-600 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            {text}
          </button>
        ))}
      </div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {!data ? (
        <p className="py-10 text-center text-slate-400">Loading…</p>
      ) : data.items.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No orders here yet.
        </div>
      ) : (
        <div className="space-y-3">
          {data.items.map((o) => {
            const [statusText, statusCls] = STATUS_TEXT[o.status];
            const next = NEXT[o.status];
            return (
              <div key={o.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{o.orderNumber}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(o.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} ·{' '}
                      {o.paymentMode === 'COD' ? 'Cash on delivery' : o.paymentMode === 'UPI' ? 'UPI' : 'Paid online'}
                      {o.paymentMode !== 'COD' && o.paymentStatus !== 'SUCCESS' ? ` (${o.paymentStatus.toLowerCase()})` : ''}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusCls}`}>{statusText}</span>
                </div>

                <ul className="mt-3 divide-y divide-slate-100">
                  {o.items.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 py-2 text-sm">
                      {resolveImageUrl(i.imageUrl) ? (
                        <img src={resolveImageUrl(i.imageUrl)!} alt="" className="h-10 w-10 rounded-md object-cover" />
                      ) : (
                        <div className="h-10 w-10 rounded-md bg-slate-100" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-slate-800">{i.name}</span>
                        <span className="text-xs text-slate-500">
                          {i.units ? `${i.units} · ` : ''}Qty {i.quantity}
                        </span>
                      </span>
                      <span className="font-medium text-slate-800">{rupees(i.price * (1 + i.gstRate / 100) * i.quantity)}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-2 grid gap-3 border-t border-slate-100 pt-3 text-sm sm:grid-cols-[1fr_auto]">
                  <div className="text-slate-600">
                    <p className="font-medium text-slate-800">
                      {o.customer.name || 'Customer'}
                      {o.customer.mobile && (
                        <a href={`tel:${o.customer.mobile}`} className="ml-2 text-red-600 hover:underline">
                          {o.customer.mobile}
                        </a>
                      )}
                    </p>
                    <p className="text-xs">{o.address}</p>
                    {o.cancelReason && <p className="mt-1 text-xs text-red-600">Cancelled: {o.cancelReason}</p>}
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">
                      {o.deliveryTotal > 0 ? `incl. delivery ${rupees(o.deliveryTotal)}` : 'Your share of this order'}
                    </p>
                    <p className="text-lg font-semibold text-slate-900">{rupees(o.total)}</p>
                  </div>
                </div>

                {o.paymentMode === 'UPI' && o.paymentStatus !== 'SUCCESS' && o.status !== 'CANCELLED' && (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {o.paymentStatus === 'FAILED'
                      ? "Mint+ couldn't confirm this UPI payment. Please don't ship."
                      : "UPI payment not confirmed yet. You can accept and pack, but don't ship until you get the 'Payment received' email."}
                  </p>
                )}
                {next && !(o.paymentMode === 'UPI' && o.paymentStatus !== 'SUCCESS' && next[0] !== 'CONFIRMED') && (
                  <button
                    onClick={() => advance(o)}
                    disabled={busyId === o.id}
                    className="mt-3 w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 sm:w-auto"
                  >
                    {busyId === o.id ? 'Updating…' : next[1]}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-1 disabled:opacity-40">
            Previous
          </button>
          <span className="text-slate-500">
            Page {page} of {pages}
          </span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-1 disabled:opacity-40">
            Next
          </button>
        </div>
      )}
      <p className="mt-6 text-center text-xs text-slate-400">Need to cancel an order or arrange a refund? Contact the Mint+ team.</p>
    </div>
  );
}
