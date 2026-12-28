import { useRef, useState } from 'react';
import { resolveImageUrl, uploadImage } from '../api/client';
import Lightbox from './Lightbox';

export default function ImageUploadField({
  label,
  value,
  onChange,
  upload = uploadImage,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  upload?: (file: File) => Promise<{ url: string }>;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLightbox, setShowLightbox] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const preview = resolveImageUrl(value);

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const { url } = await upload(file);
      onChange(url);
    } catch {
      setError('Upload failed. Try a smaller PNG/JPEG/WEBP file (max 5MB).');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <div className="flex items-center gap-3">
        {preview ? (
          <button
            type="button"
            onClick={() => setShowLightbox(true)}
            className="group relative h-16 w-16 overflow-hidden rounded-lg border border-slate-200"
            title="View image"
          >
            <img src={preview} alt="Preview" className="h-full w-full object-cover" />
            <span className="absolute inset-0 hidden items-center justify-center bg-black/40 text-[10px] text-white group-hover:flex">
              View
            </span>
          </button>
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-[10px] text-slate-400">
            No image
          </div>
        )}
        <div className="flex-1 space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileSelected}
            disabled={isUploading}
            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200"
          />
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="or paste an image URL"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
        </div>
      </div>
      {isUploading && <p className="mt-1 text-xs text-slate-500">Uploading…</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {showLightbox && preview && <Lightbox images={[preview]} onClose={() => setShowLightbox(false)} />}
    </div>
  );
}
