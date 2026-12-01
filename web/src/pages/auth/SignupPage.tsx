import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../../api/client';
import AuthLayout from './AuthLayout';
import PasswordInput from '../../components/PasswordInput';

export default function SignupPage() {
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    mobile: '',
    referralCode: (searchParams.get('ref') ?? '').toUpperCase(),
  });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await api.post('auth/signup', { ...form, referralCode: form.referralCode.trim() || undefined });
      navigate('/verify-otp', { state: { email: form.email, purpose: 'SIGNUP' } });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthLayout title="Create account" subtitle="Join MintPlus for fresh groceries delivered fast">
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Full name"
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
        />
        <input
          required
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="Email address"
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
        />
        <input
          required
          type="tel"
          value={form.mobile}
          onChange={(e) => setForm({ ...form, mobile: e.target.value })}
          placeholder="Mobile number"
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
        />
        <PasswordInput
          required
          minLength={6}
          value={form.password}
          onChange={(value) => setForm({ ...form, password: value })}
          placeholder="Password (min. 6 characters)"
        />
        <input
          value={form.referralCode}
          onChange={(e) => setForm({ ...form, referralCode: e.target.value.toUpperCase() })}
          placeholder="Referral code (optional)"
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-brand-500 py-2.5 font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
        >
          {isLoading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/signin" className="text-brand-500 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
