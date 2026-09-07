import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, resolveImageUrl } from '../api/client';
import type { Product } from '../api/types';
import { useCart } from '../context/CartContext';
import { priceWithTax, taxRate } from '../utils/pricing';
import ImageLightbox from '../components/ImageLightbox';

export default function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setAdded(false);
    setActiveImage(0);
    api
      .get<Product>(`catalog/products/${id}`)
      .then(setProduct)
      .finally(() => setIsLoading(false));
  }, [id]);

  if (isLoading) return <p className="py-10 text-center text-slate-400">Loading…</p>;
  if (!product) return <p className="py-10 text-center text-slate-400">Product not found.</p>;

  const images = (product.imageUrls.length > 0 ? product.imageUrls : product.logoUrl ? [product.logoUrl] : [])
    .map((url) => resolveImageUrl(url))
    .filter((url): url is string => Boolean(url));
  const image = images[activeImage];
  const discountPercent =
    product.mrp > product.price && product.mrp > 0
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <div>
        <div
          className="relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
          onClick={() => image && setLightboxOpen(true)}
        >
          {image ? (
            <img src={image} alt={product.name} className="h-full w-full cursor-zoom-in object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-300">No image</div>
          )}
          {discountPercent > 0 && (
            <span className="absolute left-3 top-3 rounded bg-green-600 px-2 py-1 text-xs font-bold text-white">
              {discountPercent}% OFF
            </span>
          )}
          {image && (
            <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">
              🔍 Tap to zoom
            </span>
          )}
        </div>
        {images.length > 1 && (
          <div className="mt-3 flex gap-2">
            {images.map((thumb, i) => (
              <button
                key={thumb + i}
                onClick={() => setActiveImage(i)}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${
                  i === activeImage ? 'border-brand-500' : 'border-transparent'
                }`}
              >
                <img src={thumb} alt={`${product.name} ${i + 1}`} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {lightboxOpen && <ImageLightbox images={images} startIndex={activeImage} onClose={() => setLightboxOpen(false)} />}

      <div>
        <Link to={`/category/${product.categoryId}`} className="text-xs font-medium text-brand-500 hover:underline">
          Back to category
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">{product.name}</h1>
        {product.units && <p className="mt-1 text-sm text-slate-500">{product.units}</p>}

        <div className="mt-4 flex items-baseline gap-3">
          <span className="text-3xl font-extrabold text-brand-500">₹{product.price.toFixed(2)}</span>
          {product.mrp > product.price && (
            <span className="text-lg text-slate-400 line-through">₹{product.mrp.toFixed(2)}</span>
          )}
        </div>
        {taxRate(product) > 0 && (
          <p className="mt-1 text-sm text-slate-500">
            ₹{priceWithTax(product).toFixed(2)} incl. GST ({taxRate(product)}%)
          </p>
        )}

        {product.description && <p className="mt-4 text-sm leading-relaxed text-slate-600">{product.description}</p>}

        <div className="mt-6 flex items-center gap-4">
          <div className="flex items-center rounded-lg border border-slate-300">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="px-3 py-2 text-lg text-slate-600 hover:bg-slate-50"
            >
              −
            </button>
            <span className="w-10 text-center font-medium">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => q + 1)}
              className="px-3 py-2 text-lg text-slate-600 hover:bg-slate-50"
            >
              +
            </button>
          </div>
          <button
            onClick={() => {
              add(product, quantity);
              setAdded(true);
              setTimeout(() => setAdded(false), 1500);
            }}
            className="flex-1 rounded-lg bg-brand-500 py-3 font-semibold text-white hover:bg-brand-600"
          >
            {added ? 'Added ✓' : 'Add to cart'}
          </button>
        </div>
      </div>
    </div>
  );
}
