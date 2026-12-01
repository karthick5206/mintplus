import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import LogoMark from '../components/LogoMark';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await api.post('admin/auth/forgot-password', { email });
      setSubmitted(true);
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
        <h1 className="mb-1 text-center text-2xl font-semibold text-slate-900">Forgot password</h1>

        {submitted ? (
          <>
            <p className="mb-6 text-center text-sm text-slate-600">
              If that email is registered, a reset link has been sent -- check the inbox and follow it to set a new password.
            </p>
            <Link
              to="/login"
              className="block w-full rounded-lg bg-red-600 px-4 py-2 text-center text-sm font-medium text-white transition hover:bg-red-700"
            >
              Back to sign in
            </Link>
          </>
        ) : (
          <>
            <p className="mb-6 text-center text-sm text-slate-500">Enter your admin email and we'll send you a reset link.</p>
            <form onSubmit={handleSubmit}>
              <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
              />

              {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {isLoading ? 'Sending…' : 'Send reset link'}
              </button>
            </form>
            <Link to="/login" className="mt-4 block text-center text-sm text-slate-500 hover:underline">
              Back to sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
