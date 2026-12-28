import { useEffect, useState, type FormEvent } from 'react';
import { api, resolveImageUrl } from '../api/client';
import type { Category, Paginated, Product, Vendor } from '../api/types';
import ImageGalleryField from '../components/ImageGalleryField';
import ImageUploadField from '../components/ImageUploadField';
import Lightbox from '../components/Lightbox';
import Modal from '../components/Modal';

const EMPTY_FORM = {
  vendorId: '',
  categoryId: '',
  name: '',
  description: '',
  price: '',
  // Whether the "Price" field above is being typed as the final customer price (tax already
  // included) or the base price with tax added on top -- a pure input-time convenience, not
  // something we persist: Product.price in the database is always the exclusive base, so on
  // submit an "inclusive" entry is converted once and sent the same way an "exclusive" one is.
  taxMode: 'exclusive' as 'exclusive' | 'inclusive',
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
  lowStockThreshold: '',
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [galleryPreview, setGalleryPreview] = useState<string[] | null>(null);
  const [showQuickCategory, setShowQuickCategory] = useState(false);
  const [quickCategoryName, setQuickCategoryName] = useState('');
  const [quickCategoryError, setQuickCategoryError] = useState<string | null>(null);
  const [isSavingQuickCategory, setIsSavingQuickCategory] = useState(false);
  const [adjustingStockFor, setAdjustingStockFor] = useState<Product | null>(null);
  const [adjustQuantity, setAdjustQuantity] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [isSavingAdjustment, setIsSavingAdjustment] = useState(false);
  // "Waiting for approval" tab: products sellers added through the seller portal.
  const [showPendingOnly, setShowPendingOnly] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  async function load(pendingOnly = showPendingOnly) {
    setIsLoading(true);
    try {
      const [productsResult, categoriesResult, vendorsResult, pending] = await Promise.all([
        api.get<Paginated<Product>>(pendingOnly ? 'admin/products?approval=PENDING&limit=200' : 'admin/products'),
        api.get<Category[]>('admin/categories'),
        api.get<Vendor[]>('admin/vendors'),
        api.get<{ count: number }>('admin/products/pending-count'),
      ]);
      setProducts(productsResult.items);
      setPendingCount(pending.count);
      setCategories(categoriesResult);
      setVendors(vendorsResult);
    } catch {
      setError('Failed to load products');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // "Add product" home-screen shortcut of the installed Mint+ Admin app opens /products?new=1.
  useEffect(() => {
    if (isLoading || !new URLSearchParams(window.location.search).has('new')) return;
    window.history.replaceState(null, '', '/products');
    openCreate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, vendorId: vendors[0]?.id ?? '', categoryId: categories[0]?.id ?? '' });
    setShowForm(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      vendorId: product.vendorId,
      categoryId: product.categoryId,
      name: product.name,
      description: product.description ?? '',
      price: String(product.price),
      taxMode: 'exclusive',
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
      lowStockThreshold: product.lowStockThreshold != null ? String(product.lowStockThreshold) : '',
    });
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const cgst = form.cgst ? Number(form.cgst) : 0;
    const sgst = form.sgst ? Number(form.sgst) : 0;
    const igst = form.igst ? Number(form.igst) : 0;
    const rate = cgst + sgst + igst;
    // Product.price is always stored as the base, tax-exclusive amount -- when the admin typed
    // the final (tax-included) price instead, convert it once here so the rest of the app (cart,
    // checkout, invoices) never needs to know which way it was entered.
    const enteredPrice = Number(form.price) || 0;
    const price = form.taxMode === 'inclusive' && rate > 0 ? enteredPrice / (1 + rate / 100) : enteredPrice;
    const payload = {
      vendorId: form.vendorId,
      categoryId: form.categoryId,
      name: form.name,
      description: form.description || undefined,
      price,
      mrp: Number(form.mrp),
      offerAmount: form.offerAmount ? Number(form.offerAmount) : 0,
      cgst,
      sgst,
      igst,
      deliveryCost: form.deliveryCost ? Number(form.deliveryCost) : 0,
      units: form.units || undefined,
      hsnCode: form.hsnCode || undefined,
      logoUrl: form.logoUrl || undefined,
      imageUrls: form.imageUrls,
      isTopSelling: form.isTopSelling,
      lowStockThreshold: form.lowStockThreshold ? Number(form.lowStockThreshold) : undefined,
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

  async function approve(product: Product) {
    setError(null);
    try {
      await api.post(`admin/products/${product.id}/approve`);
      await load();
    } catch {
      setError('Failed to approve product');
    }
  }

  async function reject(product: Product) {
    const note = prompt(`What should ${vendorName(product.vendorId)} fix in "${product.name}"? The seller will see this.`);
    if (!note || note.trim().length < 3) return;
    setError(null);
    try {
      await api.post(`admin/products/${product.id}/reject`, { note: note.trim() });
      await load();
    } catch {
      setError('Failed to reject product');
    }
  }

  async function deactivate(id: string) {
    if (!confirm('Deactivate this product?')) return;
    await api.delete(`admin/products/${id}`);
    await load();
  }

  function openQuickCategory() {
    setQuickCategoryName('');
    setQuickCategoryError(null);
    setShowQuickCategory(true);
  }

  // Adds a category without leaving the product form -- saves it, refreshes the category list,
  // and selects it on the product being created/edited so the admin can carry straight on.
  async function handleQuickCategorySubmit(e: FormEvent) {
    e.preventDefault();
    setQuickCategoryError(null);
    setIsSavingQuickCategory(true);
    try {
      const created = await api.post<Category>('admin/categories', {
        name: quickCategoryName,
        vendorId: form.vendorId || vendors[0]?.id,
      });
      setCategories((prev) => [...prev, created]);
      setForm((prev) => ({ ...prev, categoryId: created.id }));
      setShowQuickCategory(false);
    } catch {
      setQuickCategoryError('Failed to save category — name may already exist');
    } finally {
      setIsSavingQuickCategory(false);
    }
  }

  function openAdjustStock(product: Product) {
    setAdjustingStockFor(product);
    setAdjustQuantity('');
    setAdjustReason('');
  }

  async function submitAdjustStock(e: FormEvent) {
    e.preventDefault();
    if (!adjustingStockFor) return;
    setIsSavingAdjustment(true);
    setError(null);
    try {
      const updated = await api.post<Product>(`admin/products/${adjustingStockFor.id}/adjust-stock`, {
        quantity: Number(adjustQuantity),
        reason: adjustReason,
      });
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setAdjustingStockFor(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to adjust stock');
    } finally {
      setIsSavingAdjustment(false);
    }
  }

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? '—';
  const vendorName = (id: string) => vendors.find((v) => v.id === id)?.name ?? '—';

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

      <div className="mb-4 flex gap-2">
        {[
          [false, 'All products'],
          [true, `Waiting for approval (${pendingCount})`],
        ].map(([pending, text]) => (
          <button
            key={String(pending)}
            onClick={() => {
              setShowPendingOnly(pending as boolean);
              load(pending as boolean);
            }}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              showPendingOnly === pending
                ? 'border-red-600 bg-red-50 text-red-700'
                : pending && pendingCount > 0
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            {text as string}
          </button>
        ))}
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Image</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">MRP</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Rating</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const isLowStock =
                  product.lowStockThreshold != null && product.stockQuantity <= product.lowStockThreshold;
                return (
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
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {product.name}
                      {product.isTopSelling && <span className="ml-2 text-xs text-amber-600">★ top</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{vendorName(product.vendorId)}</td>
                    <td className="px-4 py-3 text-slate-600">{categoryName(product.categoryId)}</td>
                    <td className="px-4 py-3">₹{product.price.toFixed(2)}</td>
                    <td className="px-4 py-3 text-slate-500">₹{product.mrp.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => openAdjustStock(product)}
                        className={`font-medium hover:underline ${
                          product.stockQuantity <= 0 ? 'text-red-600' : isLowStock ? 'text-amber-600' : 'text-slate-700'
                        }`}
                        title="Adjust stock"
                      >
                        {product.stockQuantity}
                      </button>
                      {isLowStock && <span className="ml-1 text-[10px] text-amber-600">low</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {product.reviewCount > 0 ? (
                        <span>
                          ★ {product.averageRating?.toFixed(1)} <span className="text-xs text-slate-400">({product.reviewCount})</span>
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">No reviews</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {product.approvalStatus === 'PENDING' ? (
                        <span className="text-xs font-medium text-amber-600">Awaiting approval</span>
                      ) : product.approvalStatus === 'REJECTED' ? (
                        <span className="text-xs text-red-500" title={product.approvalNote ?? ''}>
                          Sent back
                        </span>
                      ) : product.isActive ? (
                        <span className="text-xs text-green-600">Active</span>
                      ) : (
                        <span className="text-xs text-red-500">Inactive</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-3 text-xs font-medium">
                        {product.approvalStatus && product.approvalStatus !== 'APPROVED' && (
                          <>
                            <button onClick={() => approve(product)} className="text-green-700 hover:underline">
                              Approve
                            </button>
                            {product.approvalStatus === 'PENDING' && (
                              <button onClick={() => reject(product)} className="text-amber-700 hover:underline">
                                Send back
                              </button>
                            )}
                          </>
                        )}
                        <button onClick={() => openEdit(product)} className="text-slate-600 hover:underline">
                          Edit
                        </button>
                        <button onClick={() => deactivate(product.id)} className="text-red-600 hover:underline">
                          Deactivate
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit product' : 'Add product'} onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Vendor</label>
              <select
                required
                value={form.vendorId}
                onChange={(e) => setForm({ ...form, vendorId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {vendors.length === 0 && <option value="">No vendors yet</option>}
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-sm font-medium text-slate-700">Category</label>
                <button type="button" onClick={openQuickCategory} className="text-xs font-medium text-red-600 hover:underline">
                  + Add category
                </button>
              </div>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {categories.length === 0 && <option value="">No categories yet</option>}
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
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Price {form.taxMode === 'inclusive' ? '(incl. tax)' : '(excl. tax)'}
                </label>
                <div className="flex gap-2">
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <select
                    value={form.taxMode}
                    onChange={(e) => setForm({ ...form, taxMode: e.target.value as 'exclusive' | 'inclusive' })}
                    className="rounded-lg border border-slate-300 px-2 py-2 text-xs"
                  >
                    <option value="exclusive">Excl. tax</option>
                    <option value="inclusive">Incl. tax</option>
                  </select>
                </div>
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
                  {form.taxMode === 'inclusive' ? (
                    <>
                      Base price (excl. tax):{' '}
                      <span className="font-semibold text-slate-800">
                        ₹
                        {(
                          Number(form.price || 0) /
                          (1 + (Number(form.cgst || 0) + Number(form.sgst || 0) + Number(form.igst || 0)) / 100)
                        ).toFixed(2)}
                      </span>
                    </>
                  ) : (
                    <>
                      Customer pays (incl. tax):{' '}
                      <span className="font-semibold text-slate-800">
                        ₹
                        {(
                          Number(form.price || 0) *
                          (1 + (Number(form.cgst || 0) + Number(form.sgst || 0) + Number(form.igst || 0)) / 100)
                        ).toFixed(2)}
                      </span>
                    </>
                  )}{' '}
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
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Low stock alert threshold (optional)</label>
              <input
                type="number"
                min={0}
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                placeholder="e.g. 10"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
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

      {showQuickCategory && (
        <Modal title="Add category" onClose={() => setShowQuickCategory(false)}>
          <form onSubmit={handleQuickCategorySubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Name</label>
              <input
                required
                autoFocus
                value={quickCategoryName}
                onChange={(e) => setQuickCategoryName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            {quickCategoryError && <p className="text-sm text-red-600">{quickCategoryError}</p>}
            <p className="text-xs text-slate-400">You can add an image for this category later from the Categories page.</p>
            <button
              type="submit"
              disabled={isSavingQuickCategory}
              className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isSavingQuickCategory ? 'Saving…' : 'Save and select'}
            </button>
          </form>
        </Modal>
      )}

      {galleryPreview && <Lightbox images={galleryPreview} onClose={() => setGalleryPreview(null)} />}

      {adjustingStockFor && (
        <Modal title={`Adjust stock — ${adjustingStockFor.name}`} onClose={() => setAdjustingStockFor(null)}>
          <form onSubmit={submitAdjustStock} className="space-y-3">
            <p className="text-sm text-slate-500">Current stock: {adjustingStockFor.stockQuantity}</p>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Quantity change (positive to add, negative to remove)
              </label>
              <input
                required
                type="number"
                value={adjustQuantity}
                onChange={(e) => setAdjustQuantity(e.target.value)}
                placeholder="e.g. 20 or -5"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Reason</label>
              <input
                required
                minLength={3}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="e.g. Physical stock count correction"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={isSavingAdjustment}
              className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isSavingAdjustment ? 'Saving…' : 'Save adjustment'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
