import { Link, useNavigate } from 'react-router-dom';
import { resolveImageUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { CartIcon, TagIcon } from '../components/Icons';
import QuantityControl from '../components/QuantityControl';
import { shopperPrice } from '../utils/pricing';
import { formatRupees } from '../utils/money';
import { useShowGst } from '../utils/useShowGst';
import { cartMinOrderShortfalls, shortfallText } from '../utils/minOrder';

export default function CartPage() {
  const showGst = useShowGst();
  const { items, setQuantity, remove, totals } = useCart();
  const { customer } = useAuth();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-sm flex-col items-center py-16 text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-50 text-brand-500">
          <CartIcon className="h-11 w-11" />
        </div>
        <h1 className="mt-5 text-xl font-extrabold text-slate-900">Your cart is empty</h1>
        <p className="mt-1 text-sm text-slate-500">Fresh bakes, oils, pulses and daily essentials are a click away.</p>
        <Link to="/" className="mt-6 rounded-xl bg-brand-500 px-8 py-3 font-bold text-white hover:bg-brand-600">
          Start shopping
        </Link>
      </div>
    );
  }

  const totalSaving = items.reduce((sum, { product, quantity }) => sum + shopperPrice(product).saveAmount * quantity, 0);
  const shortfalls = cartMinOrderShortfalls(items);

  function handleCheckout() {
    navigate(customer ? '/checkout' : '/signin', customer ? undefined : { state: { from: { pathname: '/checkout' } } });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <div className="flex items-baseline justify-between">
          <h1 className="text-2xl font-extrabold text-slate-900">
            My cart <span className="text-base font-semibold text-slate-500">· {totals.itemCount} item{totals.itemCount === 1 ? '' : 's'}</span>
          </h1>
          <Link to="/search" className="text-sm font-bold text-brand-600 hover:underline">
            + Add items
          </Link>
        </div>

        {totalSaving >= 1 && (
          <div className="flex items-center gap-2 rounded-xl bg-save-50 px-4 py-2.5 text-sm font-bold text-save-700">
            <TagIcon />
            You're saving {formatRupees(totalSaving)} on MRP
          </div>
        )}

        {items.map(({ product, quantity }) => {
          const image = resolveImageUrl(product.logoUrl);
          const price = shopperPrice(product);
          return (
            <div key={product.id} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-3">
              <Link to={`/product/${product.id}`} className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl bg-slate-50">
                {image && <img src={image} alt={product.name} className="h-full w-full object-contain p-1.5" />}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/product/${product.id}`} className="line-clamp-2 font-semibold text-slate-900 hover:text-brand-600">
                    {product.name}
                  </Link>
                  <button
                    onClick={() => remove(product.id)}
                    className="-mr-1 rounded-lg px-2 text-lg leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label={`Remove ${product.name}`}
                  >
                    ×
                  </button>
                </div>
                {product.units && <p className="text-xs text-slate-500">{product.units}</p>}
                {product.lowStock && <p className="text-xs font-semibold text-amber-700">Limited stock</p>}
                <div className="mt-2 flex items-end justify-between gap-2">
                  <div>
                    <span className="font-extrabold text-slate-900">{formatRupees(price.pay * quantity)}</span>
                    {price.mrp !== null && (
                      <span className="ml-1.5 text-xs text-slate-500 line-through">{formatRupees(price.mrp * quantity)}</span>
                    )}
                    {!product.deliveryNote && product.deliveryCost > 0 && (
                      <p className="text-xs text-slate-500">+ {formatRupees(product.deliveryCost * quantity)} delivery</p>
                    )}
                  </div>
                  <QuantityControl
                    quantity={quantity}
                    productName={product.name}
                    onAdd={() => setQuantity(product.id, 1)}
                    onChange={(q) => setQuantity(product.id, q)}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-24">
        <h2 className="mb-3 font-extrabold text-slate-900">Bill details</h2>
        <div className="space-y-2 text-sm">
          {showGst ? (
            <>
              <Row label="Item total (before GST)" value={formatRupees(totals.subtotal)} />
              <Row label="GST" value={formatRupees(totals.gstTotal)} />
            </>
          ) : (
            <Row label="Item total" value={formatRupees(totals.subtotal + totals.gstTotal)} />
          )}
          {totals.deliveryAtCheckout ? (
            <Row label="Delivery" value={totals.deliveryTotal > 0 ? `${formatRupees(totals.deliveryTotal)} + at checkout` : 'At checkout'} />
          ) : totals.deliveryTotal > 0 ? (
            <Row label="Delivery" value={formatRupees(totals.deliveryTotal)} />
          ) : (
            <Row label="Delivery" value="FREE" valueClass="font-bold text-save-700" />
          )}
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900">
            <span>{totals.deliveryAtCheckout ? 'Total (before delivery)' : 'To pay'}</span>
            <span>{formatRupees(totals.grandTotal)}</span>
          </div>
        </div>
        {shortfalls.map((s) => (
          <p key={s.vendorId} className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
            {shortfallText(s, formatRupees)}
          </p>
        ))}
        <button
          onClick={handleCheckout}
          disabled={shortfalls.length > 0}
          className="mt-4 w-full rounded-xl bg-brand-500 py-3 font-bold text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Checkout · {formatRupees(totals.grandTotal)}
        </button>
        <p className="mt-2 text-center text-xs text-slate-500">Pay by cash or UPI when your order arrives.</p>
      </div>
    </div>
  );
}

function Row({ label, value, valueClass = 'font-semibold text-slate-800' }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex justify-between text-slate-600">
      <span>{label}</span>
      <span className={valueClass}>{value}</span>
    </div>
  );
}
