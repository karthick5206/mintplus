import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { shortfallText, type MinOrderShortfall } from '../utils/minOrder';
import type { Address, Order, PaymentMode, UpiPaymentDetails } from '../api/types';
import { useCart } from '../context/CartContext';
import AddressForm from '../components/AddressForm';
import { formatRupees } from '../utils/money';
import { useShowGst } from '../utils/useShowGst';

interface PreviewCoupon {
  code: string;
  name: string;
  offerAmount: number;
}

interface CouponSuggestion {
  code: string;
  name: string;
  description: string | null;
  offerAmount: number;
  minAmount: number;
  discount: number;
}

interface OrderPreview {
  subtotal: number;
  taxableTotal: number;
  gstTotal: number;
  deliveryTotal: number;
  orderAmount: number;
  /** Sellers below their minimum order: the order can't be placed until this is empty. */
  minOrderShortfalls?: MinOrderShortfall[];
  coupon: PreviewCoupon | null;
}

export default function CheckoutPage() {
  const showGst = useShowGst();
  const { items, clear, totals } = useCart();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [preview, setPreview] = useState<OrderPreview | null>(null);
  const [suggestions, setSuggestions] = useState<CouponSuggestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPlacing, setIsPlacing] = useState(false);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('COD');
  // Set once the customer clicks "Place order" with UPI selected -- shows the QR/link, but
  // nothing is created in the database yet. The order is only created when they come back and
  // confirm they've paid; picking "Cancel" or navigating away leaves nothing behind.
  const [upiPending, setUpiPending] = useState<UpiPaymentDetails | null>(null);
  const [isStartingUpi, setIsStartingUpi] = useState(false);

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
        // Seller delivery rules depend on the address (inside/outside Tamil Nadu).
        addressId: selectedAddressId ?? undefined,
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
  }, [items, appliedCode, selectedAddressId]);

  // Suggested offers the customer is actually eligible for right now, best discount first --
  // shown so they don't have to already know a code to get a discount.
  useEffect(() => {
    if (items.length === 0 || totals.subtotal <= 0) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    api
      .get<CouponSuggestion[]>(`coupons/suggestions?orderAmount=${totals.subtotal}`)
      .then((result) => {
        if (!cancelled) setSuggestions(result);
      })
      .catch(() => {
        if (!cancelled) setSuggestions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [items, totals.subtotal]);

  async function applyCoupon(code = couponCode.trim()) {
    setCouponError(null);
    if (!code) return;
    try {
      await api.post<OrderPreview>('orders/preview', {
        items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        couponCode: code,
        addressId: selectedAddressId ?? undefined,
      });
      setAppliedCode(code);
      setCouponCode(code);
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

    // UPI: show the QR/link first. The order itself is only created once the customer confirms
    // they've actually paid (confirmUpiPaid below) -- not the instant they pick UPI.
    if (paymentMode === 'UPI') {
      setIsStartingUpi(true);
      try {
        const result = await api.post<{ upiPayment: UpiPaymentDetails }>('orders/upi-preview', {
          items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
          couponCode: appliedCode ?? undefined,
          addressId: selectedAddressId ?? undefined,
        });
        setUpiPending(result.upiPayment);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : 'Could not start UPI payment');
      } finally {
        setIsStartingUpi(false);
      }
      return;
    }

    await createOrder();
  }

  async function createOrder() {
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
              <input
                type="radio"
                checked={paymentMode === 'COD'}
                onChange={() => {
                  setPaymentMode('COD');
                  setUpiPending(null);
                }}
              />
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

          {suggestions.length > 0 && !appliedCode && (
            <div className="mb-4 space-y-2">
              <p className="text-xs font-medium text-slate-500">Available offers for you</p>
              {suggestions.map((s) => (
                <div
                  key={s.code}
                  className="flex items-center justify-between rounded-lg border border-dashed border-brand-300 bg-brand-50/50 px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {s.name} <span className="font-mono text-xs text-slate-500">({s.code})</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Save {formatRupees(s.discount)}
                      {s.description ? ` · ${s.description}` : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => applyCoupon(s.code)}
                    className="whitespace-nowrap rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600"
                  >
                    Apply
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Enter coupon code"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button onClick={() => applyCoupon()} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
              Apply
            </button>
          </div>
          {couponError && <p className="mt-2 text-xs text-red-600">{couponError}</p>}
          {preview?.coupon && (
            <p className="mt-2 text-xs text-green-700">
              {preview.coupon.name} applied: −{formatRupees(preview.coupon.offerAmount)}
            </p>
          )}
        </section>
      </div>

      <div className="h-fit rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Order summary</h2>
        <div className="space-y-1.5 text-sm">
          {showGst ? (
            <>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatRupees((preview?.subtotal ?? 0))}</span>
              </div>
              {preview?.coupon && (
                <div className="flex justify-between text-green-700">
                  <span>Coupon discount</span>
                  <span>−{formatRupees(preview.coupon.offerAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Taxable value</span>
                <span>{formatRupees((preview?.taxableTotal ?? 0))}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST</span>
                <span>{formatRupees((preview?.gstTotal ?? 0))}</span>
              </div>
            </>
          ) : (
            // GST display is off: final item prices, no tax lines. Item total - coupon + delivery
            // still equals the server's order amount.
            (() => {
              const coupon = Math.max(0, (preview?.subtotal ?? 0) - (preview?.taxableTotal ?? 0));
              return (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>Item total</span>
                    <span>{formatRupees((preview?.taxableTotal ?? 0) + (preview?.gstTotal ?? 0) + coupon)}</span>
                  </div>
                  {coupon > 0 && (
                    <div className="flex justify-between text-green-700">
                      <span>Coupon discount</span>
                      <span>−{formatRupees(coupon)}</span>
                    </div>
                  )}
                </>
              );
            })()
          )}
          <div className="flex justify-between text-slate-600">
            <span>Delivery</span>
            <span>{formatRupees((preview?.deliveryTotal ?? 0))}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
            <span>Total</span>
            <span>{formatRupees((preview?.orderAmount ?? 0))}</span>
          </div>
        </div>
        {error && <p className="mt-3 text-xs text-red-600">{error}</p>}

        {upiPending ? (
          <div className="mt-4 rounded-lg border border-slate-200 p-4 text-center">
            <img src={upiPending.qrCodeDataUrl} alt="UPI QR code" className="mx-auto h-48 w-48" />
            <p className="mt-3 text-xs text-slate-500">
              Scan with any UPI app, or on your phone tap below to open one directly.
            </p>
            <a
              href={upiPending.link}
              className="mt-3 block w-full rounded-lg border border-brand-500 py-2 text-sm font-semibold text-brand-500 hover:bg-brand-50"
            >
              Open UPI app
            </a>
            <p className="mt-2 text-xs text-slate-400">
              Paying to {upiPending.payeeName} &middot; {upiPending.vpa}
            </p>
            <button
              onClick={createOrder}
              disabled={isPlacing}
              className="mt-4 w-full rounded-lg bg-brand-500 py-3 font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
            >
              {isPlacing ? 'Confirming…' : "I've completed the payment"}
            </button>
            <button
              onClick={() => setUpiPending(null)}
              disabled={isPlacing}
              className="mt-2 w-full rounded-lg py-2 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel, choose a different payment method
            </button>
          </div>
        ) : (
          <>
          {(preview?.minOrderShortfalls ?? []).map((s) => (
            <p key={s.vendorId} className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
              {shortfallText(s, formatRupees)}
            </p>
          ))}
          <button
            onClick={placeOrder}
            disabled={isPlacing || isStartingUpi || items.length === 0 || (preview?.minOrderShortfalls?.length ?? 0) > 0}
            className="mt-4 w-full rounded-lg bg-brand-500 py-3 font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
          >
            {isStartingUpi ? 'Loading UPI details…' : isPlacing ? 'Placing order…' : 'Place order'}
          </button>
          </>
        )}
      </div>
    </div>
  );
}
