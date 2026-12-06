import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Logo from './Logo';
import { InstallAppButton } from './InstallApp';

export default function Header() {
  const { customer, logout } = useAuth();
  const { totals } = useCart();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/search');
  }

  function handleSignOut() {
    logout();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4">
        <Link to="/" className="flex flex-shrink-0 items-center gap-2 text-xl font-bold text-brand-500">
          <Logo />
          MintPlus
        </Link>

        <form onSubmit={handleSearch} className="min-w-0 flex-1">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, brands & more…"
            className="w-full rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm focus:border-brand-400 focus:outline-none"
          />
        </form>

        <nav className="flex flex-shrink-0 items-center gap-3 text-sm font-medium text-slate-700 sm:gap-4">
          <InstallAppButton />
          <Link to="/orders" className="hidden items-center gap-1 hover:text-brand-500 md:flex" title="Your orders">
            <span aria-hidden>📦</span>
            <span>Orders</span>
          </Link>

          {customer ? (
            <>
              <Link to="/account" className="flex items-center gap-1 hover:text-brand-500" title="Account">
                <span aria-hidden>👤</span>
                <span className="hidden sm:inline">{customer.name ?? 'Account'}</span>
              </Link>
              <button type="button" onClick={handleSignOut} className="hover:text-brand-500">
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/signin" className="hover:text-brand-500">
                Sign in
              </Link>
              <Link
                to="/signup"
                className="rounded-full bg-brand-500 px-3 py-1.5 text-white hover:bg-brand-600"
              >
                Sign up
              </Link>
            </>
          )}

          <Link to="/cart" className="relative flex items-center gap-1 hover:text-brand-500" title="Cart">
            <span aria-hidden>🛒</span>
            <span className="hidden sm:inline">Cart</span>
            {totals.itemCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-[10px] font-semibold text-white">
                {totals.itemCount}
              </span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
