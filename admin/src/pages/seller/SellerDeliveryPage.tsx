import { useState, type FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { sellerApi, type DeliveryRule, type SellerInfo } from '../../api/sellerClient';
import { useSeller } from './SellerAuth';

const rupees = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const inputCls =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500';

/** The seller's own delivery charges: one charge per order, free above a limit inside Tamil
 * Nadu, and a courier charge outside Tamil Nadu. Customers see this on every product. */
export default function SellerDeliveryPage() {
  const { seller } = useSeller();
  // A seller without a rule yet starts from the suggested Mint+ defaults (₹50 in Tamil Nadu,
  // free above ₹1,000, ₹200 courier outside) rather than zeros.
  const start = seller?.vendor.deliveryRule?.deliveryRuleEnabled ? seller.vendor.deliveryRule : null;
  const [enabled, setEnabled] = useState(Boolean(start));
  const [charge, setCharge] = useState(String(start?.deliveryCharge ?? 50));
  const [freeOn, setFreeOn] = useState(start ? start.freeDeliveryAbove != null : true);
  const [freeAbove, setFreeAbove] = useState(String(start?.freeDeliveryAbove ?? 1000));
  const [outside, setOutside] = useState(String(start?.outsideTnCharge ?? 200));
  // The minimum order is separate from the delivery rule, so it starts from the saved value.
  const savedMin = seller?.vendor.deliveryRule?.minOrderAmount;
  const [minOn, setMinOn] = useState(savedMin != null);
  const [minAmount, setMinAmount] = useState(String(savedMin ?? 300));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const num = (s: string) => Number(s || 0);
  const valid =
    [charge, outside, ...(freeOn ? [freeAbove] : [])].every((s) => s !== '' && num(s) >= 0) &&
    (!minOn || num(minAmount) > 0);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    setMessage(null);
    try {
      const body: DeliveryRule = {
        deliveryRuleEnabled: enabled,
        deliveryCharge: num(charge),
        freeDeliveryAbove: freeOn ? num(freeAbove) : null,
        outsideTnCharge: num(outside),
        minOrderAmount: minOn ? num(minAmount) : null,
      };
      await sellerApi.patch<SellerInfo>('delivery-rule', body);
      setMessage({ ok: true, text: 'Saved. Customers see the new delivery charges straight away.' });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof ApiError ? err.message : 'Could not save, please try again' });
    } finally {
      setSaving(false);
    }
  }

  const c = num(charge);
  const f = num(freeAbove);
  const o = num(outside);

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-xl font-bold text-slate-900">Delivery charges</h1>
      <p className="mt-1 text-sm text-slate-500">
        One delivery charge per order from your shop. It is added at checkout, based on your items' total and the customer's address.
      </p>

      <form onSubmit={save} className="mt-5 space-y-5 rounded-xl border border-slate-200 bg-white p-5">
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 h-4 w-4" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          <span>
            <span className="block text-sm font-semibold text-slate-900">Use these delivery charges</span>
            <span className="block text-xs text-slate-500">Turn off to use the delivery cost set on each product instead.</span>
          </span>
        </label>

        <fieldset disabled={!enabled} className="space-y-5 disabled:opacity-50">
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-800">Inside Tamil Nadu</p>
            <label className="block text-xs font-medium text-slate-600">Delivery charge per order (₹)</label>
            <input type="number" min={0} step="1" inputMode="numeric" className={inputCls} value={charge} onChange={(e) => setCharge(e.target.value)} />
            <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" className="h-4 w-4" checked={freeOn} onChange={(e) => setFreeOn(e.target.checked)} />
              Free delivery for bigger orders
            </label>
            {freeOn && (
              <div className="mt-2">
                <label className="block text-xs font-medium text-slate-600">Free when the order is above (₹)</label>
                <input type="number" min={0} step="1" inputMode="numeric" className={inputCls} value={freeAbove} onChange={(e) => setFreeAbove(e.target.value)} />
              </div>
            )}
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-800">Outside Tamil Nadu (courier)</p>
            <label className="block text-xs font-medium text-slate-600">Delivery charge per order (₹)</label>
            <input type="number" min={0} step="1" inputMode="numeric" className={inputCls} value={outside} onChange={(e) => setOutside(e.target.value)} />
          </div>

          <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Customers will see</p>
            <ul className="list-disc space-y-0.5 pl-5">
              <li>
                Tamil Nadu: {c > 0 ? `${rupees(c)} per order` : 'free delivery'}
                {freeOn && c > 0 ? `, free on orders above ${rupees(f)}` : ''}
              </li>
              <li>Outside Tamil Nadu: {o > 0 ? `${rupees(o)} per order` : 'free delivery'}</li>
            </ul>
          </div>
        </fieldset>

        <div className="border-t border-slate-100 pt-5">
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 h-4 w-4" checked={minOn} onChange={(e) => setMinOn(e.target.checked)} />
            <span>
              <span className="block text-sm font-semibold text-slate-900">Minimum order</span>
              <span className="block text-xs text-slate-500">Customers can't place an order from your shop below this amount.</span>
            </span>
          </label>
          {minOn && (
            <div className="mt-2">
              <label className="block text-xs font-medium text-slate-600">Minimum order (₹)</label>
              <input type="number" min={1} step="1" inputMode="numeric" className={inputCls} value={minAmount} onChange={(e) => setMinAmount(e.target.value)} />
            </div>
          )}
        </div>

        {message && <p className={`text-sm ${message.ok ? 'text-green-700' : 'text-red-600'}`}>{message.text}</p>}
        <button
          type="submit"
          disabled={saving || !valid}
          className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save delivery charges'}
        </button>
      </form>
    </div>
  );
}
