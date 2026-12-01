import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { Paginated, Product, PurchaseOrder, Supplier, Vendor } from '../api/types';
import Modal from '../components/Modal';

type DraftLine = { productId: string; orderedQty: string; costPrice: string };

const EMPTY_LINE: DraftLine = { productId: '', orderedQty: '1', costPrice: '' };

export default function PurchaseOrdersPage() {
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [supplierId, setSupplierId] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [expectedAt, setExpectedAt] = useState('');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([{ ...EMPTY_LINE }]);
  const [selected, setSelected] = useState<PurchaseOrder | null>(null);
  const [receiveQuantities, setReceiveQuantities] = useState<Record<string, string>>({});
  const [isBusy, setIsBusy] = useState(false);

  async function load() {
    setIsLoading(true);
    try {
      const [poResult, suppliersResult, vendorsResult, productsResult] = await Promise.all([
        api.get<Paginated<PurchaseOrder>>('admin/purchase-orders'),
        api.get<Supplier[]>('admin/suppliers'),
        api.get<Vendor[]>('admin/vendors'),
        api.get<Paginated<Product>>('admin/products'),
      ]);
      setPurchaseOrders(poResult.items);
      setSuppliers(suppliersResult);
      setVendors(vendorsResult);
      setProducts(productsResult.items);
    } catch {
      setError('Failed to load purchase orders');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setSupplierId(suppliers[0]?.id ?? '');
    setVendorId(vendors[0]?.id ?? '');
    setExpectedAt('');
    setNote('');
    setLines([{ ...EMPTY_LINE, productId: products[0]?.id ?? '' }]);
    setShowForm(true);
  }

  function updateLine(index: number, patch: Partial<DraftLine>) {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('admin/purchase-orders', {
        supplierId,
        vendorId,
        expectedAt: expectedAt || undefined,
        note: note || undefined,
        items: lines
          .filter((l) => l.productId)
          .map((l) => ({ productId: l.productId, orderedQty: Number(l.orderedQty), costPrice: Number(l.costPrice || 0) })),
      });
      setShowForm(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create purchase order');
    }
  }

  function openDetail(po: PurchaseOrder) {
    setSelected(po);
    setReceiveQuantities(Object.fromEntries(po.items.map((item) => [item.id, ''])));
  }

  async function setStatus(po: PurchaseOrder, status: 'ORDERED' | 'CANCELLED') {
    setIsBusy(true);
    setError(null);
    try {
      const updated = await api.patch<PurchaseOrder>(`admin/purchase-orders/${po.id}/status`, { status });
      setSelected(updated);
      setPurchaseOrders((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update status');
    } finally {
      setIsBusy(false);
    }
  }

  async function submitReceive() {
    if (!selected) return;
    const receiveLines = Object.entries(receiveQuantities)
      .filter(([, qty]) => Number(qty) > 0)
      .map(([itemId, qty]) => ({ itemId, receivedQty: Number(qty) }));
    if (receiveLines.length === 0) {
      setError('Enter a received quantity for at least one line');
      return;
    }
    setIsBusy(true);
    setError(null);
    try {
      const updated = await api.post<PurchaseOrder>(`admin/purchase-orders/${selected.id}/receive`, { lines: receiveLines });
      setSelected(updated);
      setReceiveQuantities(Object.fromEntries(updated.items.map((item) => [item.id, ''])));
      setPurchaseOrders((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to receive stock');
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Purchase orders</h1>
        <button
          onClick={openCreate}
          disabled={suppliers.length === 0 || vendors.length === 0 || products.length === 0}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
        >
          Create purchase order
        </button>
      </div>

      {error && !selected && !showForm && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            ) : purchaseOrders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  No purchase orders yet.
                </td>
              </tr>
            ) : (
              purchaseOrders.map((po) => (
                <tr key={po.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-medium text-slate-800">{po.supplier.name}</td>
                  <td className="px-4 py-3 text-slate-600">{po.vendor.name}</td>
                  <td className="px-4 py-3 text-slate-600">{po.items.length}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{po.status.replace('_', ' ')}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{new Date(po.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => openDetail(po)} className="text-xs font-medium text-slate-600 hover:underline">
                      View / Receive
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <Modal title="Create purchase order" onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-3">
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Supplier</label>
                <select
                  required
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Vendor</label>
                <select
                  required
                  value={vendorId}
                  onChange={(e) => setVendorId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Expected date (optional)</label>
                <input
                  type="date"
                  value={expectedAt}
                  onChange={(e) => setExpectedAt(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Note (optional)</label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-sm font-medium text-slate-700">Items</label>
                <button
                  type="button"
                  onClick={() => setLines((prev) => [...prev, { ...EMPTY_LINE, productId: products[0]?.id ?? '' }])}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  + Add line
                </button>
              </div>
              <div className="space-y-2">
                {lines.map((line, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <select
                      required
                      value={line.productId}
                      onChange={(e) => updateLine(index, { productId: e.target.value })}
                      className="flex-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="number"
                      min={1}
                      value={line.orderedQty}
                      onChange={(e) => updateLine(index, { orderedQty: e.target.value })}
                      placeholder="Qty"
                      className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={line.costPrice}
                      onChange={(e) => updateLine(index, { costPrice: e.target.value })}
                      placeholder="Cost ₹"
                      className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                    />
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setLines((prev) => prev.filter((_, i) => i !== index))}
                        className="text-xs text-red-600 hover:underline"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Save
            </button>
          </form>
        </Modal>
      )}

      {selected && (
        <Modal title={`Purchase order — ${selected.supplier.name}`} onClose={() => setSelected(null)}>
          <div className="space-y-4">
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
            <div className="flex items-center justify-between text-sm">
              <div>
                <p className="text-slate-500">Vendor: {selected.vendor.name}</p>
                <p className="text-xs text-slate-400">Status: {selected.status.replace('_', ' ')}</p>
              </div>
              <div className="flex gap-2">
                {selected.status === 'DRAFT' && (
                  <button
                    onClick={() => setStatus(selected, 'ORDERED')}
                    disabled={isBusy}
                    className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-900 disabled:opacity-50"
                  >
                    Mark as ordered
                  </button>
                )}
                {selected.status !== 'CANCELLED' && selected.status !== 'RECEIVED' && (
                  <button
                    onClick={() => setStatus(selected, 'CANCELLED')}
                    disabled={isBusy}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {selected.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <div className="flex-1">
                    <p className="font-medium text-slate-800">{item.product.name}</p>
                    <p className="text-xs text-slate-500">
                      Ordered {item.orderedQty} · Received {item.receivedQty} · ₹{item.costPrice.toFixed(2)} each
                    </p>
                  </div>
                  {selected.status !== 'DRAFT' && selected.status !== 'CANCELLED' && item.receivedQty < item.orderedQty && (
                    <input
                      type="number"
                      min={0}
                      max={item.orderedQty - item.receivedQty}
                      value={receiveQuantities[item.id] ?? ''}
                      onChange={(e) => setReceiveQuantities((q) => ({ ...q, [item.id]: e.target.value }))}
                      placeholder="Receive"
                      className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-center text-sm"
                    />
                  )}
                </div>
              ))}
            </div>

            {selected.status !== 'DRAFT' && selected.status !== 'CANCELLED' && selected.status !== 'RECEIVED' && (
              <button
                onClick={submitReceive}
                disabled={isBusy}
                className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                Record receipt
              </button>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
