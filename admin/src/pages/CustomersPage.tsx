import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { Customer, CustomerDetail, Paginated } from '../api/types';
import Modal from '../components/Modal';
import Badge from '../components/Badge';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [rewardDelta, setRewardDelta] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function load(query = '') {
    setIsLoading(true);
    try {
      const q = query ? `?search=${encodeURIComponent(query)}` : '';
      const result = await api.get<Paginated<Customer>>(`admin/customers${q}`);
      setCustomers(result.items);
    } catch {
      setError('Failed to load customers');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    load(search);
  }

  async function openDetail(id: string) {
    const customer = await api.get<CustomerDetail>(`admin/customers/${id}`);
    setDetail(customer);
    setRewardDelta('');
  }

  async function applyRewardDelta() {
    if (!detail || !rewardDelta) return;
    const updated = await api.patch<Customer>(`admin/customers/${detail.id}/rewards`, {
      delta: Number(rewardDelta),
    });
    setDetail({ ...detail, rewardPoints: updated.rewardPoints });
    setRewardDelta('');
    load(search);
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Customers</h1>
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <button type="submit" className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm text-white">
            Search
          </button>
        </form>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Referral code</th>
              <th className="px-4 py-3">Rewards</th>
              <th className="px-4 py-3">Verified</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            ) : (
              customers.map((customer) => (
                <tr
                  key={customer.id}
                  onClick={() => openDetail(customer.id)}
                  className="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-50"
                >
                  <td className="px-4 py-3 font-medium text-slate-800">{customer.name ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{customer.email}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{customer.referralCode}</td>
                  <td className="px-4 py-3">{customer.rewardPoints}</td>
                  <td className="px-4 py-3">{customer.isOtpVerified ? 'Yes' : 'No'}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(customer.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {detail && (
        <Modal title={detail.name ?? detail.email} onClose={() => setDetail(null)}>
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2 text-slate-600">
              <div>
                <span className="text-xs text-slate-400">Email</span>
                <p>{detail.email}</p>
              </div>
              <div>
                <span className="text-xs text-slate-400">Mobile</span>
                <p>{detail.mobile ?? '—'}</p>
              </div>
              <div>
                <span className="text-xs text-slate-400">Referral code</span>
                <p className="font-mono">{detail.referralCode}</p>
              </div>
              <div>
                <span className="text-xs text-slate-400">Reward points</span>
                <p className="font-medium">{detail.rewardPoints}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3">
              <input
                type="number"
                placeholder="+10 or -10"
                value={rewardDelta}
                onChange={(e) => setRewardDelta(e.target.value)}
                className="w-32 rounded-lg border border-slate-300 px-2 py-1 text-sm"
              />
              <button
                onClick={applyRewardDelta}
                className="rounded-lg bg-slate-800 px-3 py-1 text-sm text-white hover:bg-slate-900"
              >
                Adjust rewards
              </button>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase text-slate-400">Order history</h3>
              {detail.orders.length === 0 ? (
                <p className="text-slate-400">No orders yet.</p>
              ) : (
                <div className="space-y-2">
                  {detail.orders.map((order) => (
                    <div key={order.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2">
                      <div>
                        <p className="font-mono text-xs text-slate-500">{order.orderNumber ?? order.id.slice(0, 8)}</p>
                        <p className="text-xs text-slate-400">{new Date(order.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">₹{order.orderAmount.toFixed(2)}</p>
                        <Badge value={order.orderStatus} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
