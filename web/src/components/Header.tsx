import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Wordmark } from './Logo';
import { InstallAppButton } from './InstallApp';
import { CartIcon, OrdersIcon, SearchIcon, UserIcon } from './Icons';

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

  const navLink = 'flex items-center gap-1.5 rounded-lg px-2 py-1.5 hover:bg-slate-100 hover:text-brand-600';

  const searchForm = (className: string) => (
    <form onSubmit={handleSearch} className={className} role="search">
      <label className="flex items-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-400">
        <SearchIcon className="text-brand-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search oils, pulses, bakes…"
          aria-label="Search products"
          className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-500 focus:outline-none"
        />
      </label>
    </form>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-6">
        <Link to="/" aria-label="Mint+ home">
          <Wordmark size={36} />
        </Link>

        {searchForm('hidden min-w-0 flex-1 md:block')}

        <nav className="ml-auto flex flex-shrink-0 items-center gap-1 text-sm font-semibold text-slate-700 sm:gap-2">
          <InstallAppButton />
          <Link to="/orders" className={`${navLink} hidden md:flex`}>
            <OrdersIcon />
            <span>Orders</span>
          </Link>

          {customer ? (
            <>
              <Link to="/account" className={navLink} title="Account">
                <UserIcon />
                <span className="hidden max-w-32 truncate sm:inline">{customer.name ?? 'Account'}</span>
              </Link>
              <button type="button" onClick={handleSignOut} className="hidden rounded-lg px-2 py-1.5 hover:bg-slate-100 lg:block">
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/signin" className="rounded-lg px-2 py-1.5 hover:bg-slate-100">
                Sign in
              </Link>
              <Link to="/signup" className="hidden rounded-xl bg-brand-500 px-3.5 py-2 text-white hover:bg-brand-600 sm:block">
                Sign up
              </Link>
            </>
          )}

          <Link
            to="/cart"
            className="relative flex items-center gap-1.5 rounded-xl bg-brand-500 px-3 py-2 text-white hover:bg-brand-600"
            aria-label={`Cart, ${totals.itemCount} item${totals.itemCount === 1 ? '' : 's'}`}
          >
            <CartIcon />
            <span className="hidden sm:inline">Cart</span>
            {totals.itemCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-offer-500 px-1 text-[11px] font-bold text-white ring-2 ring-white">
                {totals.itemCount > 99 ? '99+' : totals.itemCount}
              </span>
            )}
          </Link>
        </nav>
      </div>
      {searchForm('px-4 pb-3 md:hidden')}
    </header>
  );
}
