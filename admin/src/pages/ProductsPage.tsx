import { useEffect, useState, type FormEvent } from 'react';
import { api, resolveImageUrl } from '../api/client';
import type { Category, Paginated, Product } from '../api/types';
import ImageGalleryField from '../components/ImageGalleryField';
import ImageUploadField from '../components/ImageUploadField';
import Lightbox from '../components/Lightbox';
import Modal from '../components/Modal';

const EMPTY_FORM = {
  categoryId: '',
  name: '',
  description: '',
  price: '',
  mrp: '',
  offerAmount: '',
  cgst: '',
  sgst: '',
  igst: '',
  deliveryCost: '',
  units: '',
  hsnCode: '',
  logoUrl: '',
  imageUrls: [] as string[],
  isTopSelling: false,
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [galleryPreview, setGalleryPreview] = useState<string[] | null>(null);

  async function load() {
    setIsLoading(true);
    try {
      const [productsResult, categoriesResult] = await Promise.all([
        api.get<Paginated<Product>>('admin/products'),
        api.get<Category[]>('admin/categories'),
      ]);
      setProducts(productsResult.items);
      setCategories(categoriesResult);
    } catch {
      setError('Failed to load products');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id ?? '' });
    setShowForm(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      categoryId: product.categoryId,
      name: product.name,
      description: product.description ?? '',
      price: String(product.price),
      mrp: String(product.mrp),
      offerAmount: String(product.offerAmount),
      cgst: String(product.cgst),
      sgst: String(product.sgst),
      igst: String(product.igst),
      deliveryCost: String(product.deliveryCost),
      units: product.units ?? '',
      hsnCode: product.hsnCode ?? '',
      logoUrl: product.logoUrl ?? '',
      imageUrls: product.imageUrls ?? [],
      isTopSelling: product.isTopSelling,
    });
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const payload = {
      categoryId: form.categoryId,
      name: form.name,
      description: form.description || undefined,
      price: Number(form.price),
      mrp: Number(form.mrp),
      offerAmount: form.offerAmount ? Number(form.offerAmount) : 0,
      cgst: form.cgst ? Number(form.cgst) : 0,
      sgst: form.sgst ? Number(form.sgst) : 0,
      igst: form.igst ? Number(form.igst) : 0,
      deliveryCost: form.deliveryCost ? Number(form.deliveryCost) : 0,
      units: form.units || undefined,
      hsnCode: form.hsnCode || undefined,
      logoUrl: form.logoUrl || undefined,
      imageUrls: form.imageUrls,
      isTopSelling: form.isTopSelling,
    };
    try {
      if (editing) {
        await api.patch(`admin/products/${editing.id}`, payload);
      } else {
        await api.post('admin/products', payload);
      }
      setShowForm(false);
      await load();
    } catch {
      setError('Failed to save product');
    }
  }

  async function deactivate(id: string) {
    if (!confirm('Deactivate this product?')) return;
    await api.delete(`admin/products/${id}`);
    await load();
  }

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? '—';

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Products</h1>
        <button
          onClick={openCreate}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Add product
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Image</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">MRP</th>
              <th className="px-4 py-3">Top selling</th>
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
            ) : (
              products.map((product) => (
                <tr key={product.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3">
                    {resolveImageUrl(product.logoUrl) ? (
                      <button
                        type="button"
                        onClick={() => setGalleryPreview([product.logoUrl!, ...product.imageUrls].map((u) => resolveImageUrl(u)!))}
                        title="View image"
                      >
                        <img
                          src={resolveImageUrl(product.logoUrl)!}
                          alt={product.name}
                          className="h-10 w-10 rounded-lg border border-slate-200 object-cover hover:opacity-80"
                        />
                      </button>
                    ) : (
                      <div className="h-10 w-10 rounded-lg border border-dashed border-slate-300 bg-slate-50" />
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">{product.name}</td>
                  <td className="px-4 py-3 text-slate-600">{categoryName(product.categoryId)}</td>
                  <td className="px-4 py-3">₹{product.price.toFixed(2)}</td>
                  <td className="px-4 py-3 text-slate-500">₹{product.mrp.toFixed(2)}</td>
                  <td className="px-4 py-3">{product.isTopSelling ? 'Yes' : '—'}</td>
                  <td className="px-4 py-3">
                    {product.isActive ? (
                      <span className="text-xs text-green-600">Active</span>
                    ) : (
                      <span className="text-xs text-red-500">Inactive</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3 text-xs font-medium">
                      <button onClick={() => openEdit(product)} className="text-slate-600 hover:underline">
                        Edit
                      </button>
                      <button onClick={() => deactivate(product.id)} className="text-red-600 hover:underline">
                        Deactivate
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit product' : 'Add product'} onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Category</label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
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
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Price</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">MRP</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={form.mrp}
                  onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Offer amount</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.offerAmount}
                  onChange={(e) => setForm({ ...form, offerAmount: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Delivery cost</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.deliveryCost}
                  onChange={(e) => setForm({ ...form, deliveryCost: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">CGST %</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.cgst}
                  onChange={(e) => setForm({ ...form, cgst: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">SGST %</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.sgst}
                  onChange={(e) => setForm({ ...form, sgst: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">IGST %</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.igst}
                  onChange={(e) => setForm({ ...form, igst: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {(Number(form.price) || 0) > 0 &&
              Number(form.cgst || 0) + Number(form.sgst || 0) + Number(form.igst || 0) > 0 && (
                <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  Price incl. tax:{' '}
                  <span className="font-semibold text-slate-800">
                    ₹
                    {(
                      Number(form.price || 0) *
                      (1 + (Number(form.cgst || 0) + Number(form.sgst || 0) + Number(form.igst || 0)) / 100)
                    ).toFixed(2)}
                  </span>{' '}
                  (based on CGST + SGST + IGST %)
                </p>
              )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Units (e.g. "1 kg")</label>
                <input
                  value={form.units}
                  onChange={(e) => setForm({ ...form, units: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">HSN/SAC code</label>
                <input
                  value={form.hsnCode}
                  onChange={(e) => setForm({ ...form, hsnCode: e.target.value })}
                  placeholder="e.g. 1006"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <ImageUploadField
              label="Product image (primary)"
              value={form.logoUrl}
              onChange={(url) => setForm({ ...form, logoUrl: url })}
            />
            <ImageGalleryField
              label="Additional images (gallery)"
              values={form.imageUrls}
              onChange={(urls) => setForm({ ...form, imageUrls: urls })}
            />
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.isTopSelling}
                onChange={(e) => setForm({ ...form, isTopSelling: e.target.checked })}
              />
              Show in "Top selling"
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Save
            </button>
          </form>
        </Modal>
      )}

      {galleryPreview && <Lightbox images={galleryPreview} onClose={() => setGalleryPreview(null)} />}
    </div>
  );
}
