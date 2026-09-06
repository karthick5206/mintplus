import { useEffect, useState } from 'react';

export default function Lightbox({
  images,
  startIndex = 0,
  onClose,
}: {
  images: string[];
  startIndex?: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startIndex);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(i + 1, images.length - 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(i - 1, 0));
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [images.length, onClose]);

  useEffect(() => setZoom(1), [index]);

  const current = images[index];

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-black/90"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <span className="text-sm text-white/70">
          {images.length > 1 ? `${index + 1} / ${images.length}` : 'Preview'}
        </span>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
            className="rounded-lg bg-white/10 px-2.5 py-1.5 text-sm hover:bg-white/20"
            aria-label="Zoom out"
          >
            −
          </button>
          <span className="w-12 text-center text-xs text-white/70">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom((z) => Math.min(4, z + 0.25))}
            className="rounded-lg bg-white/10 px-2.5 py-1.5 text-sm hover:bg-white/20"
            aria-label="Zoom in"
          >
            +
          </button>
          <button
            onClick={() => setZoom(1)}
            className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs hover:bg-white/20"
          >
            Reset
          </button>
          <a
            href={current}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-white/10 px-2.5 py-1.5 text-xs hover:bg-white/20"
          >
            Open original
          </a>
          <button onClick={onClose} className="rounded-lg bg-white/10 px-3 py-1.5 text-sm hover:bg-white/20">
            ✕ Close
          </button>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-auto px-4 pb-6">
        {images.length > 1 && index > 0 && (
          <button
            onClick={() => setIndex((i) => i - 1)}
            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-3 py-2 text-xl text-white hover:bg-white/20"
            aria-label="Previous"
          >
            ‹
          </button>
        )}
        <img
          src={current}
          alt="Preview"
          className="max-h-full max-w-full select-none object-contain transition-transform"
          style={{ transform: `scale(${zoom})` }}
          draggable={false}
        />
        {images.length > 1 && index < images.length - 1 && (
          <button
            onClick={() => setIndex((i) => i + 1)}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-3 py-2 text-xl text-white hover:bg-white/20"
            aria-label="Next"
          >
            ›
          </button>
        )}
      </div>
    </div>
  );
}
