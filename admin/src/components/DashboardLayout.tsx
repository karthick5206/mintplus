import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import InstallAppButton from './InstallApp';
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

// Static HTML files in admin/public, hand-edited and redeployed independently of the CRM build
// (company-profile.html; feature-summary.html embeds the PDF rendered by
// backend/scripts/render-feature-summary.mjs), so plain links rather than router routes.
const TOOLS = [
  { href: '/company-profile.html', label: 'Company profile ↗' },
  { href: '/feature-summary.html', label: 'Feature summary ↗' },
];

const COLLAPSED_KEY = 'mp-admin-nav-collapsed';
const SIDEBAR_KEY = 'mp-admin-sidebar-hidden';

function readCollapsed(): string[] {
  try {
    return JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={`h-4 w-4 transition-transform ${open ? 'rotate-0' : '-rotate-90'}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
    </svg>
  );
}

export default function DashboardLayout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false); // phones/tablets
  const [sidebarHidden, setSidebarHidden] = useState(() => localStorage.getItem(SIDEBAR_KEY) === '1'); // desktop
  const [collapsed, setCollapsed] = useState<string[]>(readCollapsed);

  // Close the phone menu after navigating, and stop the page scrolling underneath it.
  useEffect(() => setDrawerOpen(false), [location.pathname]);
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  function toggleSection(title: string) {
    setCollapsed((prev) => {
      const next = prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title];
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next));
      return next;
    });
  }

  function setAllSections(open: boolean) {
    const next = open ? [] : [...NAV_SECTIONS.map((s) => s.title), 'Tools'];
    localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next));
    setCollapsed(next);
  }

  function toggleSidebar(hidden: boolean) {
    localStorage.setItem(SIDEBAR_KEY, hidden ? '1' : '0');
    setSidebarHidden(hidden);
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const currentLabel =
    NAV_SECTIONS.flatMap((s) => s.items).find((i) => location.pathname.startsWith(i.to))?.label ?? 'Admin';

  const sidebar = (
    <>
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <Logo size={24} />
            <h1 className="text-lg font-bold text-red-600">MintPlus</h1>
          </div>
          <p className="text-xs text-slate-500">Admin console</p>
        </div>
        {/* Phones: close the drawer. Desktop: hide the sidebar. */}
        <button
          type="button"
          onClick={() => (drawerOpen ? setDrawerOpen(false) : toggleSidebar(true))}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label={drawerOpen ? 'Close menu' : 'Hide sidebar'}
          title={drawerOpen ? 'Close menu' : 'Hide sidebar'}
        >
          {drawerOpen ? '✕' : '«'}
        </button>
      </div>

      <div className="flex justify-end gap-3 px-6 pt-3 text-xs font-medium text-slate-400">
        <button type="button" onClick={() => setAllSections(true)} className="hover:text-slate-700">
          Expand all
        </button>
        <button type="button" onClick={() => setAllSections(false)} className="hover:text-slate-700">
          Collapse all
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4 pt-1">
        {NAV_SECTIONS.map((section) => {
          const hasActive = section.items.some((i) => location.pathname.startsWith(i.to));
          // The section holding the current page always stays open so you can see where you are.
          const open = hasActive || !collapsed.includes(section.title);
          return (
            <div key={section.title}>
              <button
                type="button"
                onClick={() => toggleSection(section.title)}
                aria-expanded={open}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400 hover:bg-slate-50 hover:text-slate-600"
              >
                {section.title}
                <Chevron open={open} />
              </button>
              {open && (
                <div className="space-y-0.5 pb-2">
                  {section.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-2.5 text-sm font-medium transition lg:py-2 ${
                          isActive ? 'bg-red-50 text-red-700' : 'text-slate-600 hover:bg-slate-100'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <div>
          <button
            type="button"
            onClick={() => toggleSection('Tools')}
            aria-expanded={!collapsed.includes('Tools')}
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400 hover:bg-slate-50 hover:text-slate-600"
          >
            Tools
            <Chevron open={!collapsed.includes('Tools')} />
          </button>
          {!collapsed.includes('Tools') &&
            TOOLS.map((t) => (
              <a
                key={t.href}
                href={t.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 lg:py-2"
              >
                {t.label}
              </a>
            ))}
        </div>
      </nav>

      <div className="space-y-3 border-t border-slate-200 px-5 py-4">
        <InstallAppButton />
        <div>
          <p className="truncate text-sm font-medium text-slate-800">{admin?.name}</p>
          <p className="truncate text-xs text-slate-500">{admin?.email}</p>
          <button onClick={handleLogout} className="mt-2 text-xs font-medium text-red-600 hover:underline">
            Log out
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      {!sidebarHidden && (
        <aside className="sticky top-0 hidden h-screen w-60 flex-shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
          {sidebar}
        </aside>
      )}

      {/* Phone/tablet drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[82vw] max-w-xs flex-col bg-white shadow-xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar: always on phones, and on desktop when the sidebar is hidden */}
        <header
          className={`sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/95 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur ${
            sidebarHidden ? '' : 'lg:hidden'
          }`}
        >
          <button
            type="button"
            onClick={() => (window.matchMedia('(min-width: 1024px)').matches ? toggleSidebar(false) : setDrawerOpen(true))}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <MenuIcon />
          </button>
          <Logo size={22} />
          <span className="truncate text-base font-semibold text-slate-900">{currentLabel}</span>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
