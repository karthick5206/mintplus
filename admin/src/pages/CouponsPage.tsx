import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { Coupon } from '../api/types';
import Modal from '../components/Modal';

const EMPTY_FORM = { code: '', name: '', description: '', minAmount: '0', maxAmount: '', offerAmount: '' };

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  async function load() {
    setIsLoading(true);
    try {
      setCoupons(await api.get<Coupon[]>('admin/coupons'));
    } catch {
      setError('Failed to load coupons');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setForm(EMPTY_FORM);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('admin/coupons', {
        code: form.code.toUpperCase(),
        name: form.name,
        description: form.description || undefined,
        minAmount: Number(form.minAmount || 0),
        maxAmount: form.maxAmount ? Number(form.maxAmount) : undefined,
        offerAmount: Number(form.offerAmount),
      });
      setShowForm(false);
      await load();
    } catch {
      setError('Failed to save coupon — code may already exist');
    }
  }

  async function deactivate(id: string) {
    if (!confirm('Deactivate this coupon?')) return;
    await api.delete(`admin/coupons/${id}`);
    await load();
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Coupons</h1>
        <button
          onClick={openCreate}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Add coupon
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Min amount</th>
              <th className="px-4 py-3">Max amount</th>
              <th className="px-4 py-3">Offer</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            ) : (
              coupons.map((coupon) => (
                <tr key={coupon.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-mono font-medium text-slate-800">{coupon.code}</td>
                  <td className="px-4 py-3 text-slate-600">{coupon.name}</td>
                  <td className="px-4 py-3">₹{coupon.minAmount}</td>
                  <td className="px-4 py-3 text-slate-500">{coupon.maxAmount ? `₹${coupon.maxAmount}` : '—'}</td>
                  <td className="px-4 py-3 font-medium text-green-700">₹{coupon.offerAmount}</td>
                  <td className="px-4 py-3">
                    {coupon.isActive ? (
                      <span className="text-xs text-green-600">Active</span>
                    ) : (
                      <span className="text-xs text-red-500">Inactive</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => deactivate(coupon.id)} className="text-xs font-medium text-red-600 hover:underline">
                      Deactivate
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <Modal title="Add coupon" onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Code</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Min amount</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={form.minAmount}
                  onChange={(e) => setForm({ ...form, minAmount: e.target.value.replace(/[^0-9.]/g, '') })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Max amount</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={form.maxAmount}
                  onChange={(e) => setForm({ ...form, maxAmount: e.target.value.replace(/[^0-9.]/g, '') })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Offer ₹</label>
                <input
                  required
                  type="text"
                  inputMode="decimal"
                  value={form.offerAmount}
                  onChange={(e) => setForm({ ...form, offerAmount: e.target.value.replace(/[^0-9.]/g, '') })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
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
    </div>
  );
}
