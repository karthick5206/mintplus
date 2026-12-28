import { useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import Logo from '../../components/Logo';
import { useSeller } from './SellerAuth';

const NAV = [
  { to: '/seller', label: 'Home', end: true },
  { to: '/seller/products', label: 'Products', end: false },
  { to: '/seller/orders', label: 'Orders', end: false },
  { to: '/seller/delivery', label: 'Delivery', end: false },
  { to: '/seller/shop', label: 'Shop', end: false },
];

/** Shell for the seller portal: one top bar with the vendor's name and a tab row that works the
 * same on phones and desktops (few sections, so no drawer needed). */
export default function SellerLayout() {
  const { seller, logout } = useSeller();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = seller ? `${seller.vendor.name} · Mint+ Seller` : 'Mint+ Seller';
  }, [seller]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Logo />
            <span className="text-lg font-bold text-slate-900">Mint+</span>
            <span className="hidden rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 sm:inline">Seller</span>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0 text-right">
              <p className="truncate text-sm font-semibold text-slate-800">{seller?.vendor.name}</p>
              <p className="truncate text-xs text-slate-500">{seller?.email}</p>
            </div>
            <button
              onClick={() => {
                logout();
                navigate('/seller/login');
              }}
              className="flex-none rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Sign out
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-0.5 overflow-x-auto px-2 sm:gap-1 sm:px-4">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `whitespace-nowrap border-b-2 px-2.5 py-2.5 text-sm font-medium sm:px-3 ${
                  isActive ? 'border-red-600 text-red-700' : 'border-transparent text-slate-500 hover:text-slate-800'
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
