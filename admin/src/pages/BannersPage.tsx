import { useEffect, useState, type FormEvent } from 'react';
import { api, resolveImageUrl } from '../api/client';
import type { Banner } from '../api/types';
import ImageUploadField from '../components/ImageUploadField';
import Lightbox from '../components/Lightbox';
import Modal from '../components/Modal';

const EMPTY_FORM = { imageUrl: '', title: '', isActive: true };

export default function BannersPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [preview, setPreview] = useState<string | null>(null);

  async function load() {
    setIsLoading(true);
    try {
      setBanners(await api.get<Banner[]>('admin/banners'));
    } catch {
      setError('Failed to load banners');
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

  function openEdit(banner: Banner) {
    setEditing(banner);
    setForm({ imageUrl: banner.imageUrl, title: banner.title ?? '', isActive: banner.isActive });
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.imageUrl) {
      setError('Please upload a banner image');
      return;
    }
    try {
      if (editing) {
        await api.patch(`admin/banners/${editing.id}`, form);
      } else {
        await api.post('admin/banners', form);
      }
      setShowForm(false);
      await load();
    } catch {
      setError('Failed to save banner');
    }
  }

  async function remove(id: string) {
    if (!confirm('Delete this banner? This will remove it from the storefront and app immediately.')) return;
    await api.delete(`admin/banners/${id}`);
    await load();
  }

  async function move(id: string, direction: 'up' | 'down') {
    await api.patch(`admin/banners/${id}/move/${direction}`, {});
    await load();
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Home banners</h1>
          <p className="mt-1 text-sm text-slate-500">
            Changes here reflect immediately on the web storefront and mobile app home screen.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Add banner
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="space-y-3">
        {isLoading ? (
          <p className="text-slate-400">Loading…</p>
        ) : banners.length === 0 ? (
          <p className="text-slate-400">No banners yet. Add one to show it on the home page.</p>
        ) : (
          banners.map((banner, index) => (
            <div
              key={banner.id}
              className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4"
            >
              {resolveImageUrl(banner.imageUrl) ? (
                <button
                  type="button"
                  onClick={() => setPreview(resolveImageUrl(banner.imageUrl))}
                  className="block flex-shrink-0"
                  title="View image"
                >
                  <img
                    src={resolveImageUrl(banner.imageUrl)!}
                    alt={banner.title ?? 'Banner'}
                    className="h-16 w-28 rounded-lg object-cover hover:opacity-80"
                  />
                </button>
              ) : (
                <div className="flex h-16 w-28 flex-shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-[10px] text-slate-400">
                  No image
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="truncate font-medium text-slate-800">{banner.title || 'Untitled banner'}</h3>
                  {!banner.isActive && <span className="text-xs text-red-500">inactive</span>}
                </div>
                <p className="text-xs text-slate-500">Order {banner.sortOrder}</p>
              </div>
              <div className="flex flex-shrink-0 flex-col gap-1 text-xs font-medium text-slate-500">
                <button
                  onClick={() => move(banner.id, 'up')}
                  disabled={index === 0}
                  className="hover:text-slate-800 disabled:opacity-30"
                >
                  ↑ Move up
                </button>
                <button
                  onClick={() => move(banner.id, 'down')}
                  disabled={index === banners.length - 1}
                  className="hover:text-slate-800 disabled:opacity-30"
                >
                  ↓ Move down
                </button>
              </div>
              <div className="flex flex-shrink-0 gap-3 text-xs font-medium">
                <button onClick={() => openEdit(banner)} className="text-slate-600 hover:underline">
                  Edit
                </button>
                <button onClick={() => remove(banner.id)} className="text-red-600 hover:underline">
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showForm && (
        <Modal title={editing ? 'Edit banner' : 'Add banner'} onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <ImageUploadField
              label="Banner image"
              value={form.imageUrl}
              onChange={(url) => setForm({ ...form, imageUrl: url })}
            />
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Title (optional)</label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Active (visible on storefront &amp; app)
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

      {preview && <Lightbox images={[preview]} onClose={() => setPreview(null)} />}
    </div>
  );
}
