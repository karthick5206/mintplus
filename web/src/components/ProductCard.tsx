import { Link } from 'react-router-dom';
import { resolveImageUrl } from '../api/client';
import { useCart } from '../context/CartContext';
import type { Product } from '../api/types';
import { priceWithTax, taxRate } from '../utils/pricing';
import { StarRating } from './StarRating';

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const discountPercent =
    product.mrp > product.price && product.mrp > 0
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const image = resolveImageUrl(product.logoUrl);

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:shadow-md">
      <Link to={`/product/${product.id}`} className="block">
        <div className="relative aspect-square bg-slate-50">
          {image ? (
            <img src={image} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-slate-300">No image</div>
          )}
          {discountPercent > 0 && (
            <span className="absolute left-2 top-2 rounded bg-green-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {discountPercent}% OFF
            </span>
          )}
        </div>
        <div className="p-3">
          <p className="line-clamp-2 min-h-[2.5rem] text-sm font-medium text-slate-800">{product.name}</p>
          {product.units && <p className="text-xs text-slate-400">{product.units}</p>}
          {product.vendorName && <p className="text-[11px] text-slate-400">Sold by {product.vendorName}</p>}
          {product.reviewCount > 0 && (
            <div className="mt-0.5 flex items-center gap-1">
              <StarRating rating={product.averageRating ?? 0} />
              <span className="text-[11px] text-slate-400">({product.reviewCount})</span>
            </div>
          )}
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-base font-bold text-brand-500">₹{product.price.toFixed(2)}</span>
            {product.mrp > product.price && (
              <span className="text-xs text-slate-400 line-through">₹{product.mrp.toFixed(2)}</span>
            )}
          </div>
          {taxRate(product) > 0 && (
            <p className="text-[11px] text-slate-400">₹{priceWithTax(product).toFixed(2)} incl. GST</p>
          )}
        </div>
      </Link>
      <button
        onClick={() => add(product)}
        className="mx-3 mb-3 mt-auto rounded-lg bg-brand-500 py-1.5 text-xs font-semibold text-white hover:bg-brand-600"
      >
        Add to cart
      </button>
    </div>
  );
}
