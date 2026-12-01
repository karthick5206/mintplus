import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Return, ReturnStatus } from '../api/types';

const STATUS_OPTIONS: ReturnStatus[] = ['REQUESTED', 'APPROVED', 'REJECTED', 'COMPLETED'];

export default function ReturnsPage() {
  const [returns, setReturns] = useState<Return[]>([]);
  const [statusFilter, setStatusFilter] = useState<ReturnStatus | ''>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadingCreditNoteId, setLoadingCreditNoteId] = useState<string | null>(null);

  async function load() {
    setIsLoading(true);
    setError(null);
    try {
      const query = statusFilter ? `?status=${statusFilter}` : '';
      setReturns(await api.get<Return[]>(`admin/returns${query}`));
    } catch {
      setError('Failed to load returns');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  async function act(id: string, action: 'approve' | 'reject' | 'complete') {
    setBusyId(id);
    setError(null);
    try {
      const updated = await api.post<Return>(`admin/returns/${id}/${action}`);
      setReturns((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  }

  async function viewCreditNote(ret: Return) {
    if (!ret.creditNoteId) return;
    setLoadingCreditNoteId(ret.id);
    setError(null);
    try {
      const { url } = await api.get<{ url: string }>(`admin/orders/${ret.orderId}/credit-notes/${ret.creditNoteId}/link`);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      setError('Could not open credit note');
    } finally {
      setLoadingCreditNoteId(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Returns</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ReturnStatus | '')}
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
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Refund</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            ) : returns.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                  No returns found.
                </td>
              </tr>
            ) : (
              returns.map((ret) => (
                <tr key={ret.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{ret.orderId.slice(0, 8)}</td>
                  <td className="px-4 py-3 text-slate-600">{ret.vendorOrder.vendor.name}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{ret.order.customer.name ?? '—'}</div>
                    <div className="text-xs text-slate-500">{ret.order.customer.email}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{ret.reason}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {ret.items.map((item) => `${item.orderItem.productName} ×${item.quantity}`).join(', ')}
                  </td>
                  <td className="px-4 py-3 text-slate-800">
                    {ret.status === 'COMPLETED' ? `₹${ret.refundAmount.toFixed(2)}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{ret.status}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3 text-xs font-medium">
                      {ret.status === 'REQUESTED' && (
                        <>
                          <button
                            onClick={() => act(ret.id, 'approve')}
                            disabled={busyId === ret.id}
                            className="text-green-700 hover:underline disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => act(ret.id, 'reject')}
                            disabled={busyId === ret.id}
                            className="text-red-600 hover:underline disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {ret.status === 'APPROVED' && (
                        <button
                          onClick={() => act(ret.id, 'complete')}
                          disabled={busyId === ret.id}
                          className="text-slate-700 hover:underline disabled:opacity-50"
                        >
                          Complete (restock + credit note)
                        </button>
                      )}
                      {ret.status === 'COMPLETED' && ret.creditNoteId && (
                        <button
                          onClick={() => viewCreditNote(ret)}
                          disabled={loadingCreditNoteId === ret.id}
                          className="text-amber-700 hover:underline disabled:opacity-50"
                        >
                          {loadingCreditNoteId === ret.id ? 'Opening…' : 'View credit note'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
