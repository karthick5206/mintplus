import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { AuthTokens, OtpPurpose } from '../../api/types';
import AuthLayout from './AuthLayout';

export default function OtpPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { applyAuth } = useAuth();
  const state = location.state as { email?: string; purpose?: OtpPurpose } | null;
  const email = state?.email ?? '';
  const purpose = state?.purpose ?? 'SIGNUP';

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    if (!email) navigate('/signup', { replace: true });
  }, [email, navigate]);

  if (!email) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const tokens = await api.post<AuthTokens>('auth/otp/verify', { email, code, purpose });
      applyAuth(tokens);
      navigate('/', { replace: true });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Invalid or expired code');
    } finally {
      setIsLoading(false);
    }
  }

  async function resend() {
    setError(null);
    try {
      await api.post('auth/otp/request', { email, purpose });
      setResent(true);
      setTimeout(() => setResent(false), 3000);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not resend code');
    }
  }

  return (
    <AuthLayout title="Verify your email" subtitle={`We sent a 6-digit code to ${email}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="6-digit code"
          inputMode="numeric"
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-center text-lg tracking-[0.3em]"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={isLoading || code.length !== 6}
          className="w-full rounded-lg bg-brand-500 py-2.5 font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
        >
          {isLoading ? 'Verifying…' : 'Verify'}
        </button>
      </form>
      <button onClick={resend} className="mt-4 w-full text-center text-sm text-brand-500 hover:underline">
        {resent ? 'Code resent!' : "Didn't get a code? Resend"}
      </button>
    </AuthLayout>
  );
}
