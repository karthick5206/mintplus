import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AccountPage() {
  const { customer, logout } = useAuth();
  const navigate = useNavigate();

  if (!customer) return null;

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-xl font-bold text-slate-900">Account</h1>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="text-lg font-semibold text-slate-800">{customer.name ?? '—'}</p>
        <p className="text-sm text-slate-500">{customer.email}</p>
        {customer.mobile && <p className="text-sm text-slate-500">{customer.mobile}</p>}
        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-sm">
          <div>
            <p className="text-xs uppercase text-slate-400">Reward points</p>
            <p className="font-medium text-slate-800">{customer.rewardPoints}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-slate-400">Referral code</p>
            <p className="font-medium text-slate-800">{customer.referralCode}</p>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <Link to="/addresses" className="block rounded-xl border border-slate-200 bg-white p-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
          Manage addresses
        </Link>
        <Link to="/orders" className="block rounded-xl border border-slate-200 bg-white p-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
          Order history
        </Link>
      </div>

      <button
        onClick={handleLogout}
        className="mt-6 w-full rounded-lg border border-red-200 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
      >
        Log out
      </button>
    </div>
  );
}
