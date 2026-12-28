import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import PasswordInput from '../components/PasswordInput';
import LogoMark from '../components/LogoMark';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const adminId = params.get('id') ?? '';
  const token = params.get('token') ?? '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);

  const linkLooksValid = Boolean(adminId && token);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setIsLoading(true);
    try {
      await api.post('admin/auth/reset-password', { adminId, token, newPassword });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-4 flex justify-center">
          <LogoMark size={64} />
        </div>
        <h1 className="mb-1 text-center text-2xl font-semibold text-slate-900">Reset password</h1>

        {!linkLooksValid ? (
          <>
            <p className="mb-6 text-center text-sm text-red-600">This reset link is missing or malformed.</p>
            <Link to="/forgot-password" className="block text-center text-sm text-slate-500 hover:underline">
              Request a new link
            </Link>
          </>
        ) : done ? (
          <>
            <p className="mb-6 text-center text-sm text-slate-600">Your password has been reset. You can now sign in.</p>
            <Link
              to="/login"
              className="block w-full rounded-lg bg-red-600 px-4 py-2 text-center text-sm font-medium text-white transition hover:bg-red-700"
            >
              Go to sign in
            </Link>
          </>
        ) : (
          <>
            <p className="mb-6 text-center text-sm text-slate-500">Choose a new password for this admin account.</p>
            <form onSubmit={handleSubmit}>
              <label className="mb-1 block text-sm font-medium text-slate-700">New password</label>
              <PasswordInput
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              />

              <label className="mb-1 block text-sm font-medium text-slate-700">Confirm new password</label>
              <PasswordInput
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              />

              {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {isLoading ? 'Resetting…' : 'Reset password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
