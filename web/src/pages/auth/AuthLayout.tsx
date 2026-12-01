import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import LogoMark from '../../components/LogoMark';

export default function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link to="/" className="mb-6 flex flex-col items-center gap-2 text-center text-xl font-bold text-brand-500">
          <LogoMark size={64} />
          MintPlus
        </Link>
        <h1 className="text-lg font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
