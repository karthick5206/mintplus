import { useState } from 'react';
import { api, downloadFile } from '../api/client';
import type { InvoiceListRow } from '../api/types';
import Badge from '../components/Badge';
import { downloadCsv } from '../utils/csv';

type StatusFilter = 'all' | 'active' | 'cancelled';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function thirtyDaysAgoIso() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

export default function InvoicesPage() {
  const [from, setFrom] = useState(thirtyDaysAgoIso());
  const [to, setTo] = useState(todayIso());
  const [status, setStatus] = useState<StatusFilter>('all');
  const [invoices, setInvoices] = useState<InvoiceListRow[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [isDownloadingSummary, setIsDownloadingSummary] = useState(false);
  const [isLoadingInvoiceId, setIsLoadingInvoiceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    setIsSearching(true);
    setError(null);
    try {
      setInvoices(await api.get<InvoiceListRow[]>(`admin/invoices?from=${from}&to=${to}&status=${status}`));
    } catch {
      setError('Failed to load invoices');
    } finally {
      setIsSearching(false);
    }
  }

  function exportExcel() {
    if (!invoices || invoices.length === 0) return;
    downloadCsv(
      `invoices_${from}_${to}.csv`,
      invoices.map((inv) => ({
        'Invoice #': inv.orderNumber ?? inv.id.slice(0, 8).toUpperCase(),
        Date: inv.createdAt,
        Customer: inv.customerName ?? '',
        Email: inv.customerEmail,
        Amount: inv.orderAmount,
        GST: inv.gstTotal,
        'Payment mode': inv.paymentMode,
        'Payment status': inv.paymentStatus,
        'Order status': inv.orderStatus,
        'Cancel reason': inv.cancelReason ?? '',
        'Cancelled at': inv.cancelledAt ?? '',
        'Refund amount': inv.refundAmount,
      })),
    );
  }

  async function downloadSummaryPdf() {
    setIsDownloadingSummary(true);
    setError(null);
    try {
      await downloadFile(`admin/invoices/summary-pdf?from=${from}&to=${to}&status=${status}`, `invoice_summary_${from}_${to}.pdf`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to build summary PDF');
    } finally {
      setIsDownloadingSummary(false);
    }
  }

  async function downloadZip() {
    setIsDownloadingZip(true);
    setError(null);
    try {
      await downloadFile(`admin/invoices/bulk-pdf?from=${from}&to=${to}&status=${status}`, `invoices_${from}_${to}.zip`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to build ZIP');
    } finally {
      setIsDownloadingZip(false);
    }
  }

  async function viewInvoice(id: string) {
    setIsLoadingInvoiceId(id);
    setError(null);
    try {
      const { url } = await api.get<{ url: string }>(`admin/orders/${id}/invoice-link`);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      setError('Could not open invoice');
    } finally {
      setIsLoadingInvoiceId(null);
    }
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold text-slate-900">Invoices</h1>

      <div className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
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
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="all">All</option>
            <option value="active">Active (not cancelled)</option>
            <option value="cancelled">Cancelled only</option>
          </select>
        </div>
        <button
          onClick={search}
          disabled={isSearching}
          className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
        >
          {isSearching ? 'Searching…' : 'Search'}
        </button>

        {invoices && invoices.length > 0 && (
          <div className="ml-auto flex flex-wrap gap-2">
            <button
              onClick={exportExcel}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Export CSV / Excel
            </button>
            <button
              onClick={downloadSummaryPdf}
              disabled={isDownloadingSummary}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              title="One printable summary table -- not individual invoice PDFs"
            >
              {isDownloadingSummary ? 'Building…' : 'Export PDF summary'}
            </button>
            <button
              onClick={downloadZip}
              disabled={isDownloadingZip}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              title="Bundles every invoice in range as individual PDFs in one ZIP"
            >
              {isDownloadingZip ? 'Building ZIP…' : `Download PDFs (ZIP) — ${invoices.length}`}
            </button>
          </div>
        )}
      </div>

      {isDownloadingZip && (
        <p className="mb-4 text-sm text-slate-500">
          Rendering {invoices?.length ?? 0} invoice PDF(s) — this can take a little while for a large range, please don't close this tab.
        </p>
      )}

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {invoices && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">GST</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Cancel reason</th>
                <th className="px-4 py-3">Refund</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                    No invoices found in this range.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{inv.orderNumber ?? inv.id.slice(0, 8).toUpperCase()}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{new Date(inv.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{inv.customerName ?? '—'}</div>
                      <div className="text-xs text-slate-500">{inv.customerEmail}</div>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">₹{inv.orderAmount.toFixed(2)}</td>
                    <td className="px-4 py-3 text-slate-600">₹{inv.gstTotal.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <Badge value={inv.paymentStatus} /> <span className="text-xs text-slate-500">{inv.paymentMode}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge value={inv.orderStatus} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{inv.cancelReason ?? '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{inv.refundAmount > 0 ? `₹${inv.refundAmount.toFixed(2)}` : '—'}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => viewInvoice(inv.id)}
                        disabled={isLoadingInvoiceId === inv.id}
                        className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
