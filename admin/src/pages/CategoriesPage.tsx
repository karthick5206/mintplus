import { useEffect, useState, type FormEvent } from 'react';
import { api, resolveImageUrl } from '../api/client';
import type { Category, Vendor } from '../api/types';
import ImageUploadField from '../components/ImageUploadField';
import Lightbox from '../components/Lightbox';
import Modal from '../components/Modal';

const EMPTY_FORM = { vendorId: '', name: '', imageUrl: '' };

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [preview, setPreview] = useState<string | null>(null);

  async function load() {
    setIsLoading(true);
    try {
      const [categoriesResult, vendorsResult] = await Promise.all([
        api.get<Category[]>('admin/categories'),
        api.get<Vendor[]>('admin/vendors'),
      ]);
      setCategories(categoriesResult);
      setVendors(vendorsResult);
    } catch {
      setError('Failed to load categories');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, vendorId: vendors[0]?.id ?? '' });
    setShowForm(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setForm({ vendorId: category.vendorId, name: category.name, imageUrl: category.imageUrl ?? '' });
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (editing) {
        await api.patch(`admin/categories/${editing.id}`, form);
      } else {
        await api.post('admin/categories', form);
      }
      setShowForm(false);
      await load();
    } catch {
      setError('Failed to save category');
    }
  }

  async function deactivate(id: string) {
    if (!confirm('Deactivate this category?')) return;
    await api.delete(`admin/categories/${id}`);
    await load();
  }

  const vendorName = (id: string) => vendors.find((v) => v.id === id)?.name ?? '—';

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Categories</h1>
        <button
          onClick={openCreate}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Add category
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {isLoading ? (
          <p className="text-slate-400">Loading…</p>
        ) : (
          categories.map((category) => (
            <div key={category.id} className="rounded-xl border border-slate-200 bg-white p-4">
              {resolveImageUrl(category.imageUrl) ? (
                <button
                  type="button"
                  onClick={() => setPreview(resolveImageUrl(category.imageUrl))}
                  className="mb-3 block w-full"
                  title="View image"
                >
                  <img
                    src={resolveImageUrl(category.imageUrl)!}
                    alt={category.name}
                    className="h-20 w-full rounded-lg object-cover hover:opacity-80"
                  />
                </button>
              ) : (
                <div className="mb-3 flex h-20 w-full items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-[10px] text-slate-400">
                  No image
                </div>
              )}
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-medium text-slate-800">{category.name}</h3>
                {!category.isActive && <span className="text-xs text-red-500">inactive</span>}
              </div>
              <p className="mb-1 text-xs text-slate-500">{category._count?.products ?? 0} products</p>
              <p className="mb-3 text-xs text-slate-400">{vendorName(category.vendorId)}</p>
              <div className="flex gap-3 text-xs font-medium">
                <button onClick={() => openEdit(category)} className="text-slate-600 hover:underline">
                  Edit
                </button>
                <button onClick={() => deactivate(category.id)} className="text-red-600 hover:underline">
                  Deactivate
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit category' : 'Add category'} onClose={() => setShowForm(false)}>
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
              <label className="mb-1 block text-sm font-medium text-slate-700">Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <ImageUploadField
              label="Category image"
              value={form.imageUrl}
              onChange={(url) => setForm({ ...form, imageUrl: url })}
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Save
            </button>
          </form>
        </Modal>
      )}

      {preview && <Lightbox images={[preview]} onClose={() => setPreview(null)} />}
    </div>
  );
}
