import { Link, useParams } from 'react-router-dom';

export default function OrderConfirmationPage() {
  const { id } = useParams();

  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">
        ✓
      </div>
      <h1 className="text-xl font-bold text-slate-900">Order placed!</h1>
      <p className="mt-2 text-sm text-slate-500">
        Your order <span className="font-mono">{id?.slice(0, 8)}</span> has been placed and will be paid for on
        delivery.
      </p>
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
