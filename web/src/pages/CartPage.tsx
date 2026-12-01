import { Link, useNavigate } from 'react-router-dom';
import { resolveImageUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { items, setQuantity, remove, totals } = useCart();
  const { customer } = useAuth();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-lg text-slate-500">Your cart is empty.</p>
        <Link to="/" className="mt-4 inline-block text-brand-500 hover:underline">
          Continue shopping
        </Link>
      </div>
    );
  }

  function handleCheckout() {
    navigate(customer ? '/checkout' : '/signin', customer ? undefined : { state: { from: { pathname: '/checkout' } } });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-slate-900">Your cart</h1>
          <Link to="/search" className="text-sm font-medium text-brand-500 hover:underline">
            + Add more items
          </Link>
        </div>
        {items.map(({ product, quantity }) => {
          const image = resolveImageUrl(product.logoUrl);
          return (
            <div key={product.id} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-3">
              <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-slate-50">
                {image && <img src={image} alt={product.name} className="h-full w-full object-cover" />}
              </div>
              <div className="flex-1">
                <p className="font-medium text-slate-800">{product.name}</p>
                <p className="text-xs text-slate-500">
                  ₹{product.price.toFixed(2)} {product.units ? `· ${product.units}` : ''}
                </p>
                {product.lowStock && <p className="text-xs font-medium text-amber-600">Limited stock</p>}
              </div>
              <div className="flex items-center rounded-lg border border-slate-300">
                <button
                  onClick={() => setQuantity(product.id, quantity - 1)}
                  className="px-2.5 py-1 text-slate-600 hover:bg-slate-50"
                >
                  −
                </button>
                <span className="w-8 text-center text-sm">{quantity}</span>
                <button
                  onClick={() => setQuantity(product.id, quantity + 1)}
                  className="px-2.5 py-1 text-slate-600 hover:bg-slate-50"
                >
                  +
                </button>
              </div>
              <p className="w-20 text-right font-semibold text-slate-800">₹{(product.price * quantity).toFixed(2)}</p>
              <button onClick={() => remove(product.id)} className="text-slate-400 hover:text-red-500" aria-label="Remove">
                ✕
              </button>
            </div>
          );
        })}
      </div>

      <div className="h-fit rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Order summary</h2>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>₹{totals.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>GST</span>
            <span>₹{totals.gstTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Delivery</span>
            <span>₹{totals.deliveryTotal.toFixed(2)}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
            <span>Total</span>
            <span>₹{totals.grandTotal.toFixed(2)}</span>
          </div>
        </div>
        <button
          onClick={handleCheckout}
          className="mt-4 w-full rounded-lg bg-brand-500 py-3 font-semibold text-white hover:bg-brand-600"
        >
          Proceed to checkout
        </button>
      </div>
    </div>
  );
}
