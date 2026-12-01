import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError, resolveImageUrl } from '../api/client';
import type { Product } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { priceWithTax, taxRate } from '../utils/pricing';
import ImageLightbox from '../components/ImageLightbox';
import ProductReviews from '../components/ProductReviews';
import { StarRating } from '../components/StarRating';

export default function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const { add } = useCart();
  const { customer } = useAuth();
  const [added, setAdded] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [notifySubscribed, setNotifySubscribed] = useState(false);
  const [isTogglingNotify, setIsTogglingNotify] = useState(false);
  const [notifyError, setNotifyError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!id || !customer) {
      setNotifySubscribed(false);
      return;
    }
    api
      .get<{ subscribed: boolean }>(`stock-alerts/${id}/mine`)
      .then((r) => setNotifySubscribed(r.subscribed))
      .catch(() => setNotifySubscribed(false));
  }, [id, customer]);

  async function toggleNotify() {
    if (!id) return;
    setIsTogglingNotify(true);
    setNotifyError(null);
    try {
      if (notifySubscribed) {
        await api.delete(`stock-alerts/${id}`);
        setNotifySubscribed(false);
      } else {
        await api.post(`stock-alerts/${id}`, {});
        setNotifySubscribed(true);
      }
    } catch (e) {
      setNotifyError(e instanceof ApiError ? e.message : 'Could not update notification');
    } finally {
      setIsTogglingNotify(false);
    }
  }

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
    <div>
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
        {product.vendorName && <p className="mt-1 text-xs text-slate-400">Sold by {product.vendorName}</p>}
        {product.reviewCount > 0 && (
          <div className="mt-1.5 flex items-center gap-1.5">
            <StarRating rating={product.averageRating ?? 0} />
            <span className="text-xs text-slate-500">
              {product.averageRating?.toFixed(1)} ({product.reviewCount} review{product.reviewCount === 1 ? '' : 's'})
            </span>
          </div>
        )}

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

        {product.lowStock && (
          <p className="mt-2 text-sm font-medium text-amber-600">
            Limited stock — we'll arrange this for you if it runs out before delivery.
          </p>
        )}

        {product.outOfStock && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-sm font-medium text-amber-700">Currently out of stock at our end.</p>
            {!customer ? (
              <p className="mt-1 text-xs text-slate-500">
                <Link to="/signin" className="font-medium text-brand-500 hover:underline">
                  Sign in
                </Link>{' '}
                to get notified when it's back.
              </p>
            ) : (
              <button
                onClick={toggleNotify}
                disabled={isTogglingNotify}
                className={`mt-2 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                  notifySubscribed
                    ? 'border border-slate-300 text-slate-600 hover:bg-slate-50'
                    : 'bg-brand-500 text-white hover:bg-brand-600'
                }`}
              >
                {isTogglingNotify ? 'Please wait…' : notifySubscribed ? "You'll be notified ✓ (tap to cancel)" : 'Notify me when back in stock'}
              </button>
            )}
            {notifyError && <p className="mt-1 text-xs text-red-600">{notifyError}</p>}
          </div>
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
      <ProductReviews productId={product.id} />
    </div>
  );
}
