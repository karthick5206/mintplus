import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-10 sm:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-brand-500">
            <Logo size={24} />
            MintPlus
          </Link>
          <p className="mt-2 text-sm text-slate-500">Groceries, essentials & more, delivered to your door.</p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Shop</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>
              <Link to="/" className="hover:text-brand-500">
                Home
              </Link>
            </li>
            <li>
              <Link to="/search" className="hover:text-brand-500">
                All products
              </Link>
            </li>
            <li>
              <Link to="/orders" className="hover:text-brand-500">
                Your orders
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Company</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>
              <Link to="/about" className="hover:text-brand-500">
                About us
              </Link>
            </li>
            <li>
              <Link to="/contact-us" className="hover:text-brand-500">
                Contact us
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Legal</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>
              <Link to="/privacy-policy" className="hover:text-brand-500">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link to="/terms-and-conditions" className="hover:text-brand-500">
                Terms &amp; conditions
              </Link>
            </li>
            <li>
              <Link to="/refund-policy" className="hover:text-brand-500">
                Refund policy
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} MintPlus. All rights reserved.
      </div>
    </footer>
  );
}
