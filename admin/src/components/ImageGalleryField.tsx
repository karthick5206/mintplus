import { useRef, useState } from 'react';
import { resolveImageUrl, uploadImages } from '../api/client';
import Lightbox from './Lightbox';

export default function ImageGalleryField({
  label,
  values,
  onChange,
  upload = uploadImages,
}: {
  label: string;
  values: string[];
  onChange: (urls: string[]) => void;
  upload?: (files: File[]) => Promise<{ urls: string[] }>;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previews = values.map((v) => resolveImageUrl(v)!).filter(Boolean);

  async function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    setIsUploading(true);
    try {
      const { urls } = await upload(files);
      onChange([...values, ...urls]);
    } catch {
      setError('Upload failed. Try smaller PNG/JPEG/WEBP files (max 5MB each, up to 10 at a time).');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function remove(index: number) {
    onChange(values.filter((_, i) => i !== index));
  }

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <div className="flex flex-wrap gap-3">
        {previews.map((preview, i) => (
          <div key={i} className="group relative h-20 w-20 overflow-hidden rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setLightboxIndex(i)}
              className="h-full w-full"
              title="View image"
            >
              <img src={preview} alt={`Image ${i + 1}`} className="h-full w-full object-cover" />
              <span className="absolute inset-0 hidden items-center justify-center bg-black/40 text-[10px] text-white group-hover:flex">
                View
              </span>
            </button>
            <button
              type="button"
              onClick={() => remove(i)}
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs text-white hover:bg-red-600"
              title="Remove"
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 text-slate-400 hover:border-slate-400 hover:text-slate-600 disabled:opacity-50"
        >
          <span className="text-xl leading-none">+</span>
          <span className="text-[10px]">{isUploading ? 'Uploading…' : 'Add images'}</span>
        </button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        onChange={handleFilesSelected}
        className="hidden"
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {lightboxIndex !== null && (
        <Lightbox images={previews} startIndex={lightboxIndex} onClose={() => setLightboxIndex(null)} />
      )}
    </div>
  );
}
