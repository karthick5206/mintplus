import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, resolveImageUrl } from '../api/client';
import type { Category, Paginated, Product, Vendor } from '../api/types';
import ProductCard from '../components/ProductCard';
import { initials, instagramUrl, whatsappUrl } from '../utils/sellers';

/** Full-bleed band: breaks out of Layout's centred max-w-6xl column to the screen edges. */
const BLEED = 'relative left-1/2 w-screen -translate-x-1/2';

/** Public shop page for one seller: mintplus.co.in/store/<slug>. */
export default function StorePage() {
  const { slug = '' } = useParams();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    (async () => {
      try {
        const v = await api.get<Vendor>(`catalog/vendors/${encodeURIComponent(slug)}`);
        const [list, cats] = await Promise.all([
          api.get<Paginated<Product>>(`catalog/products?vendorId=${v.id}&limit=100`),
          api.get<Category[]>('catalog/categories'),
        ]);
        if (cancelled) return;
        setVendor(v);
        setProducts(list.items);
        setCategories(cats);
        setState('ready');
        document.title = `${v.name}${v.tagline ? ` – ${v.tagline}` : ''} | MintPlus`;
      } catch {
        if (!cancelled) setState('missing');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (state === 'loading') return <p className="py-10 text-center text-slate-400">Loading…</p>;
  if (state === 'missing' || !vendor) {
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900">Shop not found</h1>
        <p className="mt-2 text-slate-500">This seller's shop isn't available right now.</p>
        <Link to="/" className="mt-6 inline-block rounded-full bg-brand-500 px-6 py-3 font-bold text-white">
          Back to Mint+
        </Link>
      </div>
    );
  }

  // Group by category, largest group first; products keep the API's newest-first order inside.
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const groups = new Map<string, Product[]>();
  for (const p of products) {
    const name = categoryName.get(p.categoryId) ?? 'More from this shop';
    groups.set(name, [...(groups.get(name) ?? []), p]);
  }
  const sections = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
  const logo = resolveImageUrl(vendor.logoUrl);
  const chatText = `Hi ${vendor.name}, I found your shop on Mint+ and have a question.`;

  return (
    <div className="-mt-6 space-y-10 pb-6">
      <section className={`${BLEED} bg-[#fbf6ee] text-[#2a1a10]`}>
        <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-8 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-10 md:py-12">
          <div className="flex items-center justify-center rounded-[28px] bg-white p-6 shadow-[0_20px_50px_-20px_rgba(90,40,10,0.35)] md:p-10">
            {logo ? (
              <img src={logo} alt={`${vendor.name} logo`} className="max-h-36 md:max-h-52" />
            ) : (
              <span className="text-5xl font-extrabold text-[#7a1c1c]">{initials(vendor.name)}</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#7a1c1c]">Seller on Mint+</p>
            <h1 className="mt-2 text-[32px] font-extrabold leading-[1.05] text-[#7a1c1c] sm:text-5xl">{vendor.name}</h1>
            {vendor.tagline && <p className="mt-3 text-lg font-semibold italic">{vendor.tagline}</p>}
            {vendor.about && <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[#4a3426]">{vendor.about}</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#products" className="rounded-full bg-[#7a1c1c] px-6 py-3 font-bold text-white hover:bg-[#5e1515]">
                Shop {products.length} product{products.length === 1 ? '' : 's'}
              </a>
              {vendor.whatsapp && (
                <a
                  href={whatsappUrl(vendor.whatsapp, chatText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-full bg-[#1f8f4e] px-5 py-3 font-bold text-white hover:bg-[#187a41]"
                >
                  <WhatsAppIcon /> WhatsApp
                </a>
              )}
              {vendor.instagram && (
                <a
                  href={instagramUrl(vendor.instagram)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-full border-2 border-[#7a1c1c]/30 bg-white px-5 py-3 font-bold text-[#7a1c1c] hover:border-[#7a1c1c]"
                >
                  <InstagramIcon /> @{vendor.instagram}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {sections.length > 1 && (
        <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Sections">
          {sections.map(([name, items]) => (
            <a
              key={name}
              href={`#${anchor(name)}`}
              className="flex-shrink-0 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:border-brand-400"
            >
              {name} <span className="text-slate-400">{items.length}</span>
            </a>
          ))}
        </nav>
      )}

      <div id="products" className="space-y-10">
        {products.length === 0 && <p className="py-8 text-center text-slate-500">Products from this seller are coming soon.</p>}
        {sections.map(([name, items]) => (
          <section key={name} id={anchor(name)} className="scroll-mt-28">
            <h2 className="mb-4 text-2xl font-extrabold text-slate-900">{name}</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {vendor.whatsapp && (
        <section className="flex flex-col items-start gap-4 rounded-3xl bg-[#7a1c1c] p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-extrabold">Questions about an order?</h2>
            <p className="mt-1 text-[#f3d9cf]">Chat with {vendor.name} on WhatsApp for bulk orders or anything else.</p>
          </div>
          <a
            href={whatsappUrl(vendor.whatsapp, chatText)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-full bg-white px-6 py-3 font-bold text-[#7a1c1c]"
          >
            <WhatsAppIcon /> Chat on WhatsApp
          </a>
        </section>
      )}
    </div>
  );
}

function anchor(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function WhatsAppIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}
