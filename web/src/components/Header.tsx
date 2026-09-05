import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Header() {
  const { customer } = useAuth();
  const { totals } = useCart();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/search');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link to="/" className="text-xl font-bold text-brand-500">
          MintPlus
        </Link>

        <form onSubmit={handleSearch} className="mx-2 flex-1">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search groceries…"
            className="w-full rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm focus:border-brand-400 focus:outline-none"
          />
        </form>

        <nav className="flex items-center gap-4 text-sm font-medium text-slate-700">
          <Link to="/orders" className="hidden sm:inline hover:text-brand-500">
            Orders
          </Link>
          <Link to={customer ? '/account' : '/signin'} className="hidden sm:inline hover:text-brand-500">
            {customer ? customer.name ?? 'Account' : 'Sign in'}
          </Link>
          <Link to="/cart" className="relative flex items-center gap-1 hover:text-brand-500">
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
