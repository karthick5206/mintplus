import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Vendor } from '../api/types';
import { storePath } from '../utils/sellers';
import { Wordmark } from './Logo';

const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.mintplus';
const SELLER_PORTAL = 'https://seller.mintplus.co.in';

export default function Footer() {
  const [sellers, setSellers] = useState<Vendor[]>([]);
  useEffect(() => {
    api
      .get<Vendor[]>('catalog/vendors')
      .then(setSellers)
      .catch(() => setSellers([]));
  }, []);

  const link = 'hover:text-brand-500';

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-10 sm:grid-cols-4 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-2 sm:col-span-4 lg:col-span-1">
          <Link to="/" aria-label="Mint+ home">
            <Wordmark size={30} />
          </Link>
          <p className="mt-2 max-w-xs text-sm text-slate-500">A marketplace for local makers across Tamil Nadu, delivered to your door.</p>
          <a
            href={PLAY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2.5 rounded-xl bg-slate-900 px-4 py-2 text-xs leading-tight text-white hover:bg-slate-800"
          >
            <svg width="20" height="22" viewBox="0 0 22 24" aria-hidden>
              <path d="M1 1l12 11L1 23z" fill="#7cc4f0" />
              <path d="M1 1l16 9-4 2z" fill="#5fd28d" />
              <path d="M1 23l16-9-4-2z" fill="#f59e0b" />
              <path d="M17 10l4 2-4 2-4-2z" fill="#c8251d" />
            </svg>
            <span>
              Get it on
              <b className="block text-[15px]">Google Play</b>
            </span>
          </a>
        </div>

        <FooterList title="Shop">
          <li><Link to="/" className={link}>Home</Link></li>
          <li><Link to="/search" className={link}>All products</Link></li>
          <li><Link to="/orders" className={link}>Your orders</Link></li>
          <li><Link to="/about" className={link}>About us</Link></li>
        </FooterList>

        <FooterList title="Sellers">
          {sellers.slice(0, 5).map((s) => (
            <li key={s.id}>
              <Link to={storePath(s)} className={link}>{s.name}</Link>
            </li>
          ))}
          <li><Link to="/contact-us" className={link}>Sell on Mint+</Link></li>
          <li><a href={SELLER_PORTAL} className={link}>Seller sign in</a></li>
        </FooterList>

        <FooterList title="Help">
          <li><Link to="/contact-us" className={link}>Contact us</Link></li>
          <li><Link to="/refund-policy" className={link}>Refund policy</Link></li>
          <li><Link to="/privacy-policy" className={link}>Privacy policy</Link></li>
          <li><Link to="/terms-and-conditions" className={link}>Terms &amp; conditions</Link></li>
        </FooterList>
      </div>

      <div className="border-t border-slate-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} MintPlus. All rights reserved.</span>
          <span>
            Powered by <b className="font-semibold text-slate-700">Vibhav Enterprise Solutions</b>
          </span>
        </div>
      </div>
    </footer>
  );
}

function FooterList({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm text-slate-600">{children}</ul>
    </div>
  );
}
