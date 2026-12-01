import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { Vendor } from '../api/types';
import Modal from '../components/Modal';

const EMPTY_FORM = {
  name: '',
  contactName: '',
  email: '',
  phone: '',
  gstin: '',
  businessAddress: '',
  showGst: true,
  showDelivery: true,
};

export default function VendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  async function load() {
    setIsLoading(true);
    try {
      setVendors(await api.get<Vendor[]>('admin/vendors'));
    } catch {
      setError('Failed to load vendors');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  }

  function openEdit(vendor: Vendor) {
    setEditing(vendor);
    setForm({
      name: vendor.name,
      contactName: vendor.contactName ?? '',
      email: vendor.email ?? '',
      phone: vendor.phone ?? '',
      gstin: vendor.gstin ?? '',
      businessAddress: vendor.businessAddress ?? '',
      showGst: vendor.showGst,
      showDelivery: vendor.showDelivery,
    });
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    // Flipping this changes how every order placed from now on is invoiced (Tax Invoice with a
    // GST breakdown vs a plain Invoice with none) -- worth a deliberate confirmation rather than
    // a stray click, since it was exactly this kind of silent flip that caused real confusion
    // during testing.
    if (editing && editing.showGst !== form.showGst) {
      const goingTo = form.showGst ? 'ON' : 'OFF';
      const confirmed = window.confirm(
        `Turn GST ${goingTo} for ${editing.name}?\n\n` +
          (form.showGst
            ? 'New orders from now on will be issued as Tax Invoices with a CGST/SGST/IGST breakdown and your GSTIN. Existing orders are unaffected.'
            : 'New orders from now on will be issued as plain Invoices -- no tax breakdown, no GSTIN printed. Existing orders are unaffected.'),
      );
      if (!confirmed) return;
    }

    const payload = {
      name: form.name,
      contactName: form.contactName || undefined,
      email: form.email || undefined,
      phone: form.phone || undefined,
      gstin: form.gstin || undefined,
      businessAddress: form.businessAddress || undefined,
      showGst: form.showGst,
      showDelivery: form.showDelivery,
    };
    try {
      if (editing) {
        await api.patch(`admin/vendors/${editing.id}`, payload);
      } else {
        await api.post('admin/vendors', payload);
      }
      setShowForm(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save vendor');
    }
  }

  async function setStatus(id: string, action: 'approve' | 'suspend') {
    await api.post(`admin/vendors/${id}/${action}`);
    await load();
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Vendors</h1>
        <button
          onClick={openCreate}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Add vendor
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3">GST / Delivery shown</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            ) : (
              vendors.map((vendor) => (
                <tr key={vendor.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-medium text-slate-800">{vendor.name}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {vendor.contactName ?? '—'}
                    {vendor.email && <div className="text-xs text-slate-500">{vendor.email}</div>}
                    {vendor.phone && <div className="text-xs text-slate-500">{vendor.phone}</div>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {vendor._count?.products ?? 0} products · {vendor._count?.categories ?? 0} categories
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {vendor.showGst ? 'GST shown' : 'GST hidden'} · {vendor.showDelivery ? 'Delivery shown' : 'Delivery hidden'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs ${
                        vendor.status === 'APPROVED'
                          ? 'text-green-600'
                          : vendor.status === 'SUSPENDED'
                            ? 'text-red-500'
                            : 'text-amber-600'
                      }`}
                    >
                      {vendor.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3 text-xs font-medium">
                      <button onClick={() => openEdit(vendor)} className="text-slate-600 hover:underline">
                        Edit
                      </button>
                      {vendor.status !== 'APPROVED' && (
                        <button onClick={() => setStatus(vendor.id, 'approve')} className="text-green-700 hover:underline">
                          Approve
                        </button>
                      )}
                      {vendor.status !== 'SUSPENDED' && (
                        <button onClick={() => setStatus(vendor.id, 'suspend')} className="text-red-600 hover:underline">
                          Suspend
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

      {showForm && (
        <Modal title={editing ? 'Edit vendor' : 'Add vendor'} onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Business name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Contact name</label>
                <input
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">GSTIN</label>
              <input
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Business address</label>
              <textarea
                value={form.businessAddress}
                onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
                rows={2}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.showGst}
                  onChange={(e) => setForm({ ...form, showGst: e.target.checked })}
                />
                Show GST on orders
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.showDelivery}
                  onChange={(e) => setForm({ ...form, showDelivery: e.target.checked })}
                />
                Show delivery charge
              </label>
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
