import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AccountPage() {
  const { customer, logout } = useAuth();
  const navigate = useNavigate();
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!customer) return null;

  function handleLogout() {
    logout();
    navigate('/');
  }

  async function handleDeleteAccount() {
    if (
      !confirm(
        'Delete your MintPlus account? Your profile, saved addresses, and wishlist will be permanently removed. This cannot be undone.',
      )
    ) {
      return;
    }
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await api.delete('account/me');
      logout();
      navigate('/');
    } catch {
      setDeleteError('Could not delete your account. Please try again.');
    } finally {
      setIsDeleting(false);
    }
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

      <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wide text-slate-400">About &amp; policies</p>
      <div className="space-y-2">
        {LEGAL_LINKS.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <span>
              <span className="mr-2">{link.icon}</span>
              {link.label}
            </span>
            <span className="text-slate-300">›</span>
          </Link>
        ))}
      </div>

      <button
        onClick={handleLogout}
        className="mt-6 w-full rounded-lg border border-red-200 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
      >
        Log out
      </button>

      <div className="mt-8 border-t border-slate-200 pt-6">
        {deleteError && <p className="mb-2 text-sm text-red-600">{deleteError}</p>}
        <button
          onClick={handleDeleteAccount}
          disabled={isDeleting}
          className="text-sm font-medium text-red-600 hover:underline disabled:opacity-50"
        >
          {isDeleting ? 'Deleting account…' : 'Delete my account'}
        </button>
        <p className="mt-1 text-xs text-slate-400">Permanently removes your profile, addresses, and wishlist.</p>
      </div>
    </div>
  );
}

const LEGAL_LINKS = [
  { to: '/about', label: 'About us', icon: 'ℹ️' },
  { to: '/privacy-policy', label: 'Privacy policy', icon: '🔒' },
  { to: '/terms-and-conditions', label: 'Terms & conditions', icon: '📄' },
  { to: '/refund-policy', label: 'Refund policy', icon: '↩️' },
];
