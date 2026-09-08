import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Order, UpiPaymentDetails } from '../api/types';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const location = useLocation();
  const orderFromState = (location.state as { order?: Order } | null)?.order;

  const [upiPayment, setUpiPayment] = useState<UpiPaymentDetails | undefined>(orderFromState?.upiPayment);
  const paymentMode = orderFromState?.paymentMode;

  useEffect(() => {
    // A page refresh loses the router state the checkout flow passed along, so re-fetch the QR
    // -- it's fully derived from the order id and amount, so this is safe to regenerate anytime.
    if (paymentMode === 'UPI' && !upiPayment && id) {
      api.get<UpiPaymentDetails>(`orders/${id}/upi-payment`).then(setUpiPayment).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, paymentMode]);

  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">
        ✓
      </div>
      <h1 className="text-xl font-bold text-slate-900">Order placed!</h1>
      <p className="mt-2 text-sm text-slate-500">
        Your order <span className="font-mono">{id?.slice(0, 8)}</span> has been placed
        {paymentMode === 'UPI' ? '.' : ' and will be paid for on delivery.'}
      </p>

      {paymentMode === 'UPI' && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-left">
          <h2 className="mb-3 text-center text-sm font-semibold text-slate-700">Complete your payment</h2>
          {upiPayment ? (
            <>
              <img src={upiPayment.qrCodeDataUrl} alt="UPI QR code" className="mx-auto h-56 w-56" />
              <p className="mt-3 text-center text-xs text-slate-500">
                Scan with any UPI app, or on your phone tap below to open one directly.
              </p>
              <a
                href={upiPayment.link}
                className="mt-3 block w-full rounded-lg bg-brand-500 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-600"
              >
                Open UPI app
              </a>
              <p className="mt-3 text-center text-xs text-slate-400">
                Paying to {upiPayment.payeeName} &middot; {upiPayment.vpa}
              </p>
              <p className="mt-2 text-center text-xs text-slate-400">
                We'll confirm your payment shortly after it's received.
              </p>
            </>
          ) : (
            <p className="text-center text-sm text-slate-400">Loading payment details…</p>
          )}
        </div>
      )}

      <div className="mt-6 flex justify-center gap-3">
        <Link to={`/orders/${id}`} className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">
          View order
        </Link>
        <Link to="/" className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
