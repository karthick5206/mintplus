import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

const NAV_SECTIONS: { title: string; items: { to: string; label: string }[] }[] = [
  {
    title: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard' }],
  },
  {
    title: 'Sales',
    items: [
      { to: '/orders', label: 'Orders' },
      { to: '/invoices', label: 'Invoices' },
      { to: '/returns', label: 'Returns' },
      { to: '/coupons', label: 'Coupons' },
      { to: '/customers', label: 'Customers' },
    ],
  },
  {
    title: 'Catalog',
    items: [
      { to: '/products', label: 'Products' },
      { to: '/categories', label: 'Categories' },
      { to: '/reviews', label: 'Reviews' },
      { to: '/banners', label: 'Banners' },
    ],
  },
  {
    title: 'Vendors & inventory',
    items: [
      { to: '/vendors', label: 'Vendors' },
      { to: '/suppliers', label: 'Suppliers' },
      { to: '/purchase-orders', label: 'Purchase orders' },
    ],
  },
  {
    title: 'Insights',
    items: [{ to: '/reports', label: 'Reports' }],
  },
];

export default function DashboardLayout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="flex w-60 flex-shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-5">
          <div className="flex items-center gap-2">
            <Logo size={24} />
            <h1 className="text-lg font-bold text-red-600">MintPlus</h1>
          </div>
          <p className="text-xs text-slate-500">Admin console</p>
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title}>
              <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                {section.title}
              </p>
              <div className="space-y-1">
                {section.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `block rounded-lg px-3 py-2 text-sm font-medium transition ${
                        isActive ? 'bg-red-50 text-red-700' : 'text-slate-600 hover:bg-slate-100'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
          <div>
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Tools</p>
            {/* Static HTML file (admin/public/company-profile.html) -- a plain link, not a react-router
                route, since it's meant to be hand-edited and redeployed independently of the CRM build. */}
            <a
              href="/company-profile.html"
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              Company profile ↗
            </a>
            {/* Static HTML file (admin/public/feature-summary.html) embedding the generated PDF
                at admin/public/downloads/mintplus-feature-summary.pdf -- regenerate via
                backend/scripts/render-feature-summary.mjs whenever the feature set changes. */}
            <a
              href="/feature-summary.html"
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              Feature summary ↗
            </a>
          </div>
        </nav>
        <div className="border-t border-slate-200 px-6 py-4">
          <p className="truncate text-sm font-medium text-slate-800">{admin?.name}</p>
          <p className="truncate text-xs text-slate-500">{admin?.email}</p>
          <button
            onClick={handleLogout}
            className="mt-3 text-xs font-medium text-red-600 hover:underline"
          >
            Log out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-8">
        <Outlet />
      </main>
    </div>
  );
}
