import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import type { Address, Order, PaymentMode } from '../api/types';
import { useCart } from '../context/CartContext';
import AddressForm from '../components/AddressForm';

interface PreviewCoupon {
  code: string;
  name: string;
  offerAmount: number;
}

interface OrderPreview {
  subtotal: number;
  taxableTotal: number;
  gstTotal: number;
  deliveryTotal: number;
  orderAmount: number;
  coupon: PreviewCoupon | null;
}

export default function CheckoutPage() {
  const { items, clear } = useCart();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [preview, setPreview] = useState<OrderPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPlacing, setIsPlacing] = useState(false);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('COD');

  useEffect(() => {
    api.get<Address[]>('addresses').then((list) => {
      setAddresses(list);
      const def = list.find((a) => a.isDefault) ?? list[0];
      if (def) setSelectedAddressId(def.id);
      if (list.length === 0) setShowAddressForm(true);
    });
  }, []);

  // Server-computed preview mirrors create()'s exact totals math (discount applied to taxable
  // value, GST recalculated on the reduced base) so what's shown here always matches what's charged.
  useEffect(() => {
    if (items.length === 0) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    api
      .post<OrderPreview>('orders/preview', {
        items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        couponCode: appliedCode ?? undefined,
      })
      .then((result) => {
        if (!cancelled) setPreview(result);
      })
      .catch(() => {
        if (!cancelled) setPreview(null);
      });
    return () => {
      cancelled = true;
    };
  }, [items, appliedCode]);

  async function applyCoupon() {
    setCouponError(null);
    const code = couponCode.trim();
    if (!code) return;
    try {
      await api.post<OrderPreview>('orders/preview', {
        items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        couponCode: code,
      });
      setAppliedCode(code);
    } catch (e) {
      setCouponError(e instanceof ApiError ? e.message : 'Could not apply coupon');
    }
  }

  async function placeOrder() {
    if (!selectedAddressId) {
      setError('Please select or add a delivery address');
      return;
    }
    setError(null);
    setIsPlacing(true);
    try {
      const order = await api.post<Order>('orders', {
        items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        addressId: selectedAddressId,
        paymentMode,
        couponCode: appliedCode ?? undefined,
      });
      clear();
      navigate(`/order-confirmation/${order.id}`, { state: { order } });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not place order');
    } finally {
      setIsPlacing(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">Delivery address</h2>
            <button onClick={() => setShowAddressForm((v) => !v)} className="text-xs font-medium text-brand-500 hover:underline">
              {showAddressForm ? 'Cancel' : '+ Add new'}
            </button>
          </div>

          {showAddressForm && (
            <AddressForm
              onSaved={(address) => {
                setAddresses((prev) => [...prev, address]);
                setSelectedAddressId(address.id);
                setShowAddressForm(false);
              }}
            />
          )}

          {!showAddressForm && (
            <div className="space-y-2">
              {addresses.length === 0 && <p className="text-sm text-slate-400">No saved addresses yet.</p>}
              {addresses.map((address) => (
                <label
                  key={address.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${
                    selectedAddressId === address.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200'
                  }`}
                >
                  <input
                    type="radio"
                    checked={selectedAddressId === address.id}
                    onChange={() => setSelectedAddressId(address.id)}
                    className="mt-1"
                  />
                  <span>
                    {[address.houseNo, address.addressLine, address.landmark, address.city, address.state, address.pincode]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </label>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Payment method</h2>
          <div className="space-y-2">
            <label
              className={`flex items-center gap-3 rounded-lg border p-3 text-sm ${
                paymentMode === 'COD' ? 'border-brand-500 bg-brand-50' : 'border-slate-200'
              }`}
            >
              <input type="radio" checked={paymentMode === 'COD'} onChange={() => setPaymentMode('COD')} />
              <span className="font-medium">Cash on delivery</span>
            </label>
            <label
              className={`flex items-center gap-3 rounded-lg border p-3 text-sm ${
                paymentMode === 'UPI' ? 'border-brand-500 bg-brand-50' : 'border-slate-200'
              }`}
            >
              <input type="radio" checked={paymentMode === 'UPI'} onChange={() => setPaymentMode('UPI')} />
              <span className="font-medium">Pay via UPI (GPay / PhonePe / Paytm)</span>
            </label>
          </div>
          {paymentMode === 'UPI' && (
            <p className="mt-2 text-xs text-slate-400">
              You'll get a QR code / UPI link to pay after placing the order. We'll confirm payment and start
              processing shortly after.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Coupon</h2>
          <div className="flex gap-2">
            <input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Enter coupon code"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button onClick={applyCoupon} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
              Apply
            </button>
          </div>
          {couponError && <p className="mt-2 text-xs text-red-600">{couponError}</p>}
          {preview?.coupon && (
            <p className="mt-2 text-xs text-green-700">
              {preview.coupon.name} applied: −₹{preview.coupon.offerAmount.toFixed(2)}
            </p>
          )}
        </section>
      </div>

      <div className="h-fit rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Order summary</h2>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>₹{(preview?.subtotal ?? 0).toFixed(2)}</span>
          </div>
          {preview?.coupon && (
            <div className="flex justify-between text-green-700">
              <span>Coupon discount</span>
              <span>−₹{preview.coupon.offerAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-600">
            <span>Taxable value</span>
            <span>₹{(preview?.taxableTotal ?? 0).toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>GST</span>
            <span>₹{(preview?.gstTotal ?? 0).toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Delivery</span>
            <span>₹{(preview?.deliveryTotal ?? 0).toFixed(2)}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
            <span>Total</span>
            <span>₹{(preview?.orderAmount ?? 0).toFixed(2)}</span>
          </div>
        </div>
        {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
        <button
          onClick={placeOrder}
          disabled={isPlacing || items.length === 0}
          className="mt-4 w-full rounded-lg bg-brand-500 py-3 font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
        >
          {isPlacing ? 'Placing order…' : 'Place order'}
        </button>
      </div>
    </div>
  );
}
