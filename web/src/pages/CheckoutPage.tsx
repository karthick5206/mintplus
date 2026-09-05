import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import type { Address, Order } from '../api/types';
import { useCart } from '../context/CartContext';
import AddressForm from '../components/AddressForm';

interface AppliedCoupon {
  couponId: string;
  code: string;
  name: string;
  offerAmount: number;
}

export default function CheckoutPage() {
  const { items, totals, clear } = useCart();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPlacing, setIsPlacing] = useState(false);

  useEffect(() => {
    api.get<Address[]>('addresses').then((list) => {
      setAddresses(list);
      const def = list.find((a) => a.isDefault) ?? list[0];
      if (def) setSelectedAddressId(def.id);
      if (list.length === 0) setShowAddressForm(true);
    });
  }, []);

  async function applyCoupon() {
    setCouponError(null);
    if (!couponCode.trim()) return;
    try {
      const result = await api.post<AppliedCoupon>('coupons/check', {
        code: couponCode.trim(),
        orderAmount: totals.grandTotal,
      });
      setAppliedCoupon(result);
    } catch (e) {
      setCouponError(e instanceof ApiError ? e.message : 'Could not apply coupon');
      setAppliedCoupon(null);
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
        paymentMode: 'COD',
        couponCode: appliedCoupon?.code,
      });
      clear();
      navigate(`/order-confirmation/${order.id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not place order');
    } finally {
      setIsPlacing(false);
    }
  }

  const couponAmount = appliedCoupon?.offerAmount ?? 0;
  const grandTotal = Math.max(0, totals.grandTotal - couponAmount);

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
          <div className="flex items-center gap-3 rounded-lg border border-brand-500 bg-brand-50 p-3 text-sm">
            <input type="radio" checked readOnly />
            <span className="font-medium">Cash on delivery</span>
          </div>
          <p className="mt-2 text-xs text-slate-400">Online payment coming soon.</p>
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
          {appliedCoupon && (
            <p className="mt-2 text-xs text-green-700">
              {appliedCoupon.name} applied: −₹{appliedCoupon.offerAmount.toFixed(2)}
            </p>
          )}
        </section>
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
          {couponAmount > 0 && (
            <div className="flex justify-between text-green-700">
              <span>Coupon discount</span>
              <span>−₹{couponAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
            <span>Total</span>
            <span>₹{grandTotal.toFixed(2)}</span>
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
