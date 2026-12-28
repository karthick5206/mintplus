import { Link } from 'react-router-dom';
import { resolveImageUrl } from '../api/client';
import { useCart } from '../context/CartContext';
import type { Product } from '../api/types';
import { shopperPrice } from '../utils/pricing';
import { formatRupees } from '../utils/money';
import { StarRating } from './StarRating';
import QuantityControl from './QuantityControl';

export default function ProductCard({ product }: { product: Product }) {
  const { items, add, setQuantity } = useCart();
  const inCart = items.find((i) => i.product.id === product.id)?.quantity ?? 0;
  const price = shopperPrice(product);
  const image = resolveImageUrl(product.logoUrl);

  return (
    <div className="group relative flex flex-col rounded-2xl border border-slate-200 bg-white p-2.5 transition hover:border-brand-100 hover:shadow-[0_6px_20px_-8px_rgba(10,92,150,0.25)]">
      <Link to={`/product/${product.id}`} className="block">
        <div className="relative aspect-square overflow-hidden rounded-xl bg-slate-50">
          {image ? (
            <img src={image} alt={product.name} loading="lazy" className="h-full w-full object-contain p-2 transition group-hover:scale-[1.03]" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">No image</div>
          )}
          {price.savePercent > 0 && (
            <span className="absolute left-2 top-2 rounded-md bg-offer-500 px-1.5 py-0.5 text-[11px] font-extrabold text-white">
              {price.savePercent}% OFF
            </span>
          )}
        </div>
        <div className="px-0.5 pt-2.5">
          {product.units && <p className="text-xs text-slate-500">{product.units}</p>}
          <p className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5 text-slate-900">{product.name}</p>
          {product.vendorName && <p className="mt-0.5 text-[11px] text-slate-500">Sold by {product.vendorName}</p>}
          {product.reviewCount > 0 && (
            <div className="mt-0.5 flex items-center gap-1">
              <StarRating rating={product.averageRating ?? 0} />
              <span className="text-[11px] text-slate-500">({product.reviewCount})</span>
            </div>
          )}
        </div>
      </Link>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-2 px-0.5 pt-2">
        <div className="min-w-0">
          <p className="text-base font-extrabold text-slate-900">{formatRupees(price.pay)}</p>
          {price.mrp !== null && <p className="text-xs text-slate-500 line-through">{formatRupees(price.mrp)}</p>}
        </div>
        <QuantityControl
          quantity={inCart}
          productName={product.name}
          onAdd={() => add(product)}
          onChange={(q) => setQuantity(product.id, q)}
        />
      </div>
      {product.deliveryNote ? (
        <p className="truncate px-0.5 pt-1.5 text-[11px] font-semibold text-slate-500" title={product.deliveryInfo ?? undefined}>
          {product.deliveryNote}
        </p>
      ) : (
        <p className={`px-0.5 pt-1.5 text-[11px] font-semibold ${product.deliveryCost > 0 ? 'text-slate-500' : 'text-save-700'}`}>
          {product.deliveryCost > 0 ? `+ ${formatRupees(product.deliveryCost)} delivery` : 'Free delivery'}
        </p>
      )}
    </div>
  );
}
