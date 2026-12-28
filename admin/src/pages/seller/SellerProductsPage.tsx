import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, resolveImageUrl } from '../../api/client';
import { sellerApi, sellerUploadImage, sellerUploadImages } from '../../api/sellerClient';
import type { Product } from '../../api/types';
import ImageGalleryField from '../../components/ImageGalleryField';
import ImageUploadField from '../../components/ImageUploadField';
import Modal from '../../components/Modal';
import { useSeller } from './SellerAuth';

type SellerProduct = Product & { categoryName: string };
interface Category {
  id: string;
  name: string;
}

const GST_RATES = [0, 5, 12, 18, 28];
const EMPTY = {
  categoryId: '',
  name: '',
  description: '',
  sellingPrice: '', // what the customer pays, GST included
  gstRate: '0',
  mrp: '',
  units: '',
  hsnCode: '',
  deliveryCost: '',
  lowStockThreshold: '',
  openingStock: '',
  logoUrl: '',
  imageUrls: [] as string[],
};

const round2 = (n: number) => Math.round(n * 100) / 100;
const gstOf = (p: Product) => p.cgst + p.sgst + p.igst;
/** Product.price is stored before GST; sellers see and type the price the customer pays. */
const customerPrice = (p: Product) => round2(p.price * (1 + gstOf(p) / 100));

function StatusPill({ p }: { p: SellerProduct }) {
  if (p.approvalStatus === 'PENDING')
    return <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">Waiting for approval</span>;
  if (p.approvalStatus === 'REJECTED')
    return <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">Needs changes</span>;
  return p.isActive ? (
    <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">Live</span>
  ) : (
    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Hidden</span>
  );
}

export default function SellerProductsPage() {
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'live' | 'pending' | 'rejected' | 'hidden'>('all');
  const [editing, setEditing] = useState<SellerProduct | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  // Sellers who aren't GST registered sell at a fixed price: no GST box, rate always 0.
  const noGst = useSeller().seller?.vendor.showGst === false;
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [stockFor, setStockFor] = useState<SellerProduct | null>(null);
  const [stockQty, setStockQty] = useState('');
  const [stockReason, setStockReason] = useState('');

  async function load() {
    try {
      const [p, c] = await Promise.all([
        sellerApi.get<SellerProduct[]>('products'),
        sellerApi.get<Category[]>('categories'),
      ]);
      setProducts(p);
      setCategories(c);
    } catch {
      setError('Could not load your products');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Dashboard "Add a product" button links here with ?new=1.
  useEffect(() => {
    if (isLoading || !new URLSearchParams(window.location.search).has('new')) return;
    window.history.replaceState(null, '', '/seller/products');
    openCreate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY, categoryId: categories[0]?.id ?? '' });
    setFormError(null);
    setShowForm(true);
  }

  function openEdit(p: SellerProduct) {
    setEditing(p);
    setForm({
      categoryId: p.categoryId,
      name: p.name,
      description: p.description ?? '',
      sellingPrice: String(customerPrice(p)),
      gstRate: String(gstOf(p)),
      mrp: String(p.mrp),
      units: p.units ?? '',
      hsnCode: p.hsnCode ?? '',
      deliveryCost: p.deliveryCost ? String(p.deliveryCost) : '',
      lowStockThreshold: p.lowStockThreshold != null ? String(p.lowStockThreshold) : '',
      openingStock: '',
      logoUrl: p.logoUrl ?? '',
      imageUrls: p.imageUrls ?? [],
    });
    setFormError(null);
    setShowForm(true);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const selling = Number(form.sellingPrice);
    const mrp = Number(form.mrp);
    const rate = noGst ? 0 : Number(form.gstRate) || 0;
    if (mrp < selling) {
      setFormError('MRP cannot be lower than the selling price.');
      return;
    }
    if (!form.logoUrl) {
      setFormError('Please add a main product photo.');
      return;
    }
    const half = round2(rate / 2);
    const payload = {
      categoryId: form.categoryId,
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      price: round2(selling / (1 + rate / 100)),
      mrp,
      // GST within Tamil Nadu: split equally into CGST and SGST.
      cgst: half,
      sgst: rate - half,
      igst: 0,
      deliveryCost: form.deliveryCost ? Number(form.deliveryCost) : 0,
      units: form.units.trim() || undefined,
      hsnCode: form.hsnCode.trim() || undefined,
      logoUrl: form.logoUrl,
      imageUrls: form.imageUrls,
      lowStockThreshold: form.lowStockThreshold ? Number(form.lowStockThreshold) : undefined,
    };
    setSaving(true);
    try {
      if (editing) {
        await sellerApi.patch(`products/${editing.id}`, payload);
      } else {
        const created = await sellerApi.post<Product>('products', payload);
        const opening = Number(form.openingStock) || 0;
        if (opening > 0) {
          await sellerApi.post(`products/${created.id}/adjust-stock`, { quantity: opening, reason: 'Opening stock' });
        }
      }
      setShowForm(false);
      await load();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not save the product');
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisible(p: SellerProduct) {
    setError(null);
    try {
      await sellerApi.patch(`products/${p.id}`, { isActive: !p.isActive });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the product');
    }
  }

  async function submitStock(e: FormEvent) {
    e.preventDefault();
    if (!stockFor) return;
    setSaving(true);
    try {
      await sellerApi.post(`products/${stockFor.id}/adjust-stock`, { quantity: Number(stockQty), reason: stockReason });
      setStockFor(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update stock');
    } finally {
      setSaving(false);
    }
  }

  const shown = products.filter((p) =>
    filter === 'all'
      ? true
      : filter === 'pending'
        ? p.approvalStatus === 'PENDING'
        : filter === 'rejected'
          ? p.approvalStatus === 'REJECTED'
          : filter === 'live'
            ? p.approvalStatus === 'APPROVED' && p.isActive
            : p.approvalStatus === 'APPROVED' && !p.isActive,
  );
  const counts = {
    all: products.length,
    live: products.filter((p) => p.approvalStatus === 'APPROVED' && p.isActive).length,
    pending: products.filter((p) => p.approvalStatus === 'PENDING').length,
    rejected: products.filter((p) => p.approvalStatus === 'REJECTED').length,
    hidden: products.filter((p) => p.approvalStatus === 'APPROVED' && !p.isActive).length,
  };
  const FILTERS: [typeof filter, string][] = [
    ['all', 'All'],
    ['live', 'Live'],
    ['pending', 'Waiting for approval'],
    ['rejected', 'Needs changes'],
    ['hidden', 'Hidden'],
  ];
  const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';
  const label = 'mb-1 block text-sm font-medium text-slate-700';
  const rate = noGst ? 0 : Number(form.gstRate) || 0;
  const selling = Number(form.sellingPrice) || 0;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">My products</h1>
        <button onClick={openCreate} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">
          Add product
        </button>
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map(([key, text]) =>
          key === 'all' || counts[key] > 0 ? (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${
                filter === key ? 'border-red-600 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              {text} ({counts[key]})
            </button>
          ) : null,
        )}
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {isLoading ? (
        <p className="py-10 text-center text-slate-400">Loading…</p>
      ) : products.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
          <p className="font-medium text-slate-700">You haven't added any products yet.</p>
          <p className="mt-1 text-sm text-slate-500">Add your first product. Mint+ will check it and put it live.</p>
          <button onClick={openCreate} className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">
            Add product
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => {
            const low = p.lowStockThreshold != null && p.stockQuantity <= p.lowStockThreshold;
            return (
              <div key={p.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-3">
                <div className="flex gap-3">
                  {resolveImageUrl(p.logoUrl) ? (
                    <img src={resolveImageUrl(p.logoUrl)!} alt="" className="h-20 w-20 flex-none rounded-lg border border-slate-100 object-cover" />
                  ) : (
                    <div className="h-20 w-20 flex-none rounded-lg border border-dashed border-slate-300 bg-slate-50" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-medium text-slate-800">{p.name}</p>
                    <p className="text-xs text-slate-500">
                      {p.categoryName}
                      {p.units ? ` · ${p.units}` : ''}
                    </p>
                    <p className="mt-1 text-sm">
                      <span className="font-semibold text-slate-900">₹{customerPrice(p).toFixed(2)}</span>
                      {p.mrp > customerPrice(p) && <span className="ml-1.5 text-xs text-slate-400 line-through">₹{p.mrp.toFixed(2)}</span>}
                    </p>
                    <div className="mt-1">
                      <StatusPill p={p} />
                    </div>
                  </div>
                </div>
                {p.approvalStatus === 'REJECTED' && p.approvalNote && (
                  <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                    <span className="font-semibold">Mint+ says:</span> {p.approvalNote} Edit the product to send it again.
                  </p>
                )}
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                  <button
                    onClick={() => {
                      setStockFor(p);
                      setStockQty('');
                      setStockReason('');
                    }}
                    className={`font-medium hover:underline ${p.stockQuantity <= 0 ? 'text-red-600' : low ? 'text-amber-600' : 'text-slate-700'}`}
                  >
                    Stock: {p.stockQuantity}
                    {low && p.stockQuantity > 0 ? ' (low)' : ''}
                  </button>
                  <div className="flex gap-3 font-medium">
                    {p.approvalStatus === 'APPROVED' && (
                      <button onClick={() => toggleVisible(p)} className="text-slate-600 hover:underline">
                        {p.isActive ? 'Hide' : 'Show'}
                      </button>
                    )}
                    <button onClick={() => openEdit(p)} className="text-red-600 hover:underline">
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <Modal title={editing ? 'Edit product' : 'Add product'} onClose={() => setShowForm(false)}>
          <form onSubmit={submit} className="space-y-3">
            {!editing && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                New products go live after Mint+ approves them, usually within a day.
              </p>
            )}
            {editing?.approvalStatus === 'APPROVED' && (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">Changes to a live product show on the store straight away.</p>
            )}
            <div>
              <label className={label}>Category</label>
              <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className={input}>
                {categories.length === 0 && <option value="">No categories yet</option>}
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-400">Need a category that isn't here? Ask the Mint+ team to add it.</p>
            </div>
            <div>
              <label className={label}>Product name</label>
              <input required minLength={2} maxLength={150} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} />
            </div>
            <div>
              <label className={label}>Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Ingredients, taste, shelf life, how to store…"
                className={input}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label}>Selling price (₹)</label>
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  inputMode="decimal"
                  value={form.sellingPrice}
                  onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                  className={input}
                />
                <p className="mt-1 text-xs text-slate-400">{noGst ? 'Fixed price: what the customer pays' : 'What the customer pays, GST included'}</p>
              </div>
              <div>
                <label className={label}>MRP (₹)</label>
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  inputMode="decimal"
                  value={form.mrp}
                  onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                  className={input}
                />
              </div>
              {noGst ? (
                <div>
                  <label className={label}>GST</label>
                  <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">No GST (fixed price)</p>
                </div>
              ) : (
              <div>
                <label className={label}>GST rate</label>
                <select value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: e.target.value })} className={input}>
                  {GST_RATES.map((r) => (
                    <option key={r} value={r}>
                      {r === 0 ? 'No GST (0%)' : `${r}%`}
                    </option>
                  ))}
                  {!GST_RATES.includes(rate) && <option value={rate}>{rate}%</option>}
                </select>
              </div>
              )}
              <div>
                <label className={label}>Pack size</label>
                <input value={form.units} onChange={(e) => setForm({ ...form, units: e.target.value })} placeholder="e.g. 500 g, 1 kg" className={input} />
              </div>
              <div>
                <label className={label}>HSN code</label>
                <input value={form.hsnCode} onChange={(e) => setForm({ ...form, hsnCode: e.target.value })} placeholder="optional" className={input} />
              </div>
              <div>
                <label className={label}>Delivery charge (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.deliveryCost}
                  onChange={(e) => setForm({ ...form, deliveryCost: e.target.value })}
                  placeholder="0"
                  className={input}
                />
              </div>
              {!editing && (
                <div>
                  <label className={label}>Opening stock</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.openingStock}
                    onChange={(e) => setForm({ ...form, openingStock: e.target.value })}
                    placeholder="e.g. 50"
                    className={input}
                  />
                </div>
              )}
              <div>
                <label className={label}>Low-stock alert at</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.lowStockThreshold}
                  onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                  placeholder="5"
                  className={input}
                />
              </div>
            </div>
            {selling > 0 && rate > 0 && (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                Price before GST ₹{(selling / (1 + rate / 100)).toFixed(2)} + GST {rate}% ₹{(selling - selling / (1 + rate / 100)).toFixed(2)} = ₹
                {selling.toFixed(2)}
              </p>
            )}
            <ImageUploadField
              label="Main photo"
              value={form.logoUrl}
              onChange={(url) => setForm({ ...form, logoUrl: url })}
              upload={sellerUploadImage}
            />
            <ImageGalleryField
              label="More photos (optional)"
              values={form.imageUrls}
              onChange={(urls) => setForm({ ...form, imageUrls: urls })}
              upload={sellerUploadImages}
            />
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Send for approval'}
            </button>
          </form>
        </Modal>
      )}

      {stockFor && (
        <Modal title={`Update stock: ${stockFor.name}`} onClose={() => setStockFor(null)}>
          <form onSubmit={submitStock} className="space-y-3">
            <p className="text-sm text-slate-500">In stock now: {stockFor.stockQuantity}</p>
            <div>
              <label className={label}>Change (use a minus sign to remove)</label>
              <input
                required
                type="number"
                step="1"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                placeholder="e.g. 20 or -5"
                className={input}
              />
            </div>
            <div>
              <label className={label}>Reason</label>
              <input
                required
                minLength={3}
                value={stockReason}
                onChange={(e) => setStockReason(e.target.value)}
                placeholder="e.g. New batch made"
                className={input}
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Update stock'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
