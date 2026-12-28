import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { sellerApi, type SellerDashboard } from '../../api/sellerClient';
import { useSeller } from './SellerAuth';

const rupees = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function SellerDashboardPage() {
  const { seller } = useSeller();
  const [data, setData] = useState<SellerDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    sellerApi
      .get<SellerDashboard>('dashboard')
      .then(setData)
      .catch(() => setError('Could not load your dashboard'));
  }, []);

  const tiles = data
    ? [
        { label: 'Open orders', value: data.openOrders, to: '/seller/orders', tone: data.openOrders > 0 ? 'text-blue-700' : '' },
        { label: 'Sales this month', value: rupees(data.thisMonth.sales), sub: `${data.thisMonth.orders} orders`, to: '/seller/orders' },
        { label: 'Live products', value: data.products.live, to: '/seller/products' },
        {
          label: 'Waiting for approval',
          value: data.products.pending,
          to: '/seller/products',
          tone: data.products.pending > 0 ? 'text-amber-700' : '',
        },
        {
          label: 'Need changes',
          value: data.products.rejected,
          to: '/seller/products',
          tone: data.products.rejected > 0 ? 'text-red-700' : '',
        },
        { label: 'Low stock', value: data.products.lowStock, to: '/seller/products', tone: data.products.lowStock > 0 ? 'text-amber-700' : '' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Welcome, {seller?.name}</h1>
        <p className="text-sm text-slate-500">Here is how {seller?.vendor.name} is doing on Mint+.</p>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {tiles.map((t) => (
          <Link key={t.label} to={t.to} className="rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-300">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{t.label}</p>
            <p className={`mt-1 text-2xl font-semibold ${t.tone || 'text-slate-900'}`}>{t.value}</p>
            {t.sub && <p className="text-xs text-slate-400">{t.sub}</p>}
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-2 font-semibold text-slate-900">How selling on Mint+ works</h2>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-600">
            <li>Add your products with clear photos, price and stock.</li>
            <li>Mint+ checks each new product, usually within a day, then it goes live on mintplus.co.in and the app.</li>
            <li>When a customer orders, it shows under Orders. Accept it, then mark it shipped and delivered.</li>
            <li>Keep stock up to date so customers never order something you don't have.</li>
          </ol>
          <Link
            to="/seller/products?new=1"
            className="mt-4 inline-block rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Add a product
          </Link>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-2 font-semibold text-slate-900">Your business details</h2>
          <dl className="grid grid-cols-[110px_1fr] gap-y-1.5 text-sm">
            <dt className="text-slate-500">Business</dt>
            <dd className="text-slate-800">{seller?.vendor.name}</dd>
            <dt className="text-slate-500">Contact</dt>
            <dd className="text-slate-800">{seller?.vendor.contactName || '—'}</dd>
            <dt className="text-slate-500">Phone</dt>
            <dd className="text-slate-800">{seller?.vendor.phone || '—'}</dd>
            <dt className="text-slate-500">Email</dt>
            <dd className="break-all text-slate-800">{seller?.vendor.email || '—'}</dd>
            <dt className="text-slate-500">GSTIN</dt>
            <dd className="text-slate-800">{seller?.vendor.gstin || '—'}</dd>
            <dt className="text-slate-500">Address</dt>
            <dd className="text-slate-800">{seller?.vendor.businessAddress || '—'}</dd>
          </dl>
          <p className="mt-3 text-xs text-slate-400">To change these details, contact the Mint+ team.</p>
        </div>
      </div>
    </div>
  );
}
