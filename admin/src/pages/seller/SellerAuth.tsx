import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { getSellerToken, sellerApi, setSellerToken, type SellerInfo } from '../../api/sellerClient';
import PasswordInput from '../../components/PasswordInput';
import LogoMark from '../../components/LogoMark';

interface SellerAuthValue {
  seller: SellerInfo | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const SellerAuthContext = createContext<SellerAuthValue | undefined>(undefined);

export function SellerAuthProvider({ children }: { children: ReactNode }) {
  const [seller, setSeller] = useState<SellerInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!getSellerToken()) {
      setIsLoading(false);
      return;
    }
    sellerApi
      .get<SellerInfo>('auth/me')
      .then(setSeller)
      .catch(() => setSellerToken(null))
      .finally(() => setIsLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const res = await sellerApi.auth<{ accessToken: string }>('login', { email, password });
    setSellerToken(res.accessToken);
    setSeller(await sellerApi.get<SellerInfo>('auth/me'));
  }

  function logout() {
    setSellerToken(null);
    setSeller(null);
  }

  return <SellerAuthContext.Provider value={{ seller, isLoading, login, logout }}>{children}</SellerAuthContext.Provider>;
}

export function useSeller() {
  const ctx = useContext(SellerAuthContext);
  if (!ctx) throw new Error('useSeller must be used within SellerAuthProvider');
  return ctx;
}

export function SellerProtected({ children }: { children: ReactNode }) {
  const { seller, isLoading } = useSeller();
  if (isLoading) return <div className="flex min-h-screen items-center justify-center text-slate-400">Loading…</div>;
  if (!seller) return <Navigate to="/seller/login" replace />;
  return <>{children}</>;
}

const inputCls =
  'mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500';

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-4 flex justify-center">
          <LogoMark size={64} />
        </div>
        <h1 className="mb-1 text-center text-2xl font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="mb-6 text-center text-sm text-slate-500">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}

export function SellerLoginPage() {
  const { login, seller } = useSeller();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Mint+ Seller';
  }, []);
  if (seller) return <Navigate to="/seller" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email, password);
      navigate('/seller');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Mint+ Seller" subtitle="Sign in to manage your products and orders on Mint+.">
      <form onSubmit={submit}>
        <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
        <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
        <PasswordInput
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputCls}
        />
        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <Link to="/seller/forgot-password" className="mt-4 block text-center text-sm text-slate-500 hover:underline">
          Forgot password?
        </Link>
        <p className="mt-6 text-center text-xs text-slate-400">
          Want to sell on Mint+?{' '}
          <a href="https://mintplus.co.in/contact-us" className="text-red-600 hover:underline">
            Contact us
          </a>
        </p>
      </form>
    </Card>
  );
}

export function SellerForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await sellerApi.auth('forgot-password', { email });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Forgot password" subtitle="We'll email you a link to set a new password.">
      {sent ? (
        <p className="text-center text-sm text-slate-600">If that email has a seller account, a reset link is on its way.</p>
      ) : (
        <form onSubmit={submit}>
          <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
      <Link to="/seller/login" className="mt-4 block text-center text-sm text-slate-500 hover:underline">
        Back to sign in
      </Link>
    </Card>
  );
}

export function SellerResetPasswordPage() {
  const [params] = useSearchParams();
  const sellerId = params.get('id') ?? '';
  const token = params.get('token') ?? '';
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (pw !== pw2) {
      setError('Passwords do not match');
      return;
    }
    setBusy(true);
    try {
      await sellerApi.auth('reset-password', { sellerId, token, newPassword: pw });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Set a new password">
      {!sellerId || !token ? (
        <p className="mb-4 text-center text-sm text-red-600">This reset link is missing or malformed.</p>
      ) : done ? (
        <p className="mb-4 text-center text-sm text-slate-600">Your password has been reset. You can now sign in.</p>
      ) : (
        <form onSubmit={submit} className="mt-4">
          <label className="mb-1 block text-sm font-medium text-slate-700">New password (min 8 characters)</label>
          <PasswordInput required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} className={inputCls} />
          <label className="mb-1 block text-sm font-medium text-slate-700">Confirm password</label>
          <PasswordInput required minLength={8} value={pw2} onChange={(e) => setPw2(e.target.value)} className={inputCls} />
          {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save password'}
          </button>
        </form>
      )}
      <Link to="/seller/login" className="mt-4 block text-center text-sm text-slate-500 hover:underline">
        Go to sign in
      </Link>
    </Card>
  );
}
