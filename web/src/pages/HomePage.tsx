import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, resolveImageUrl } from '../api/client';
import type { Category, Paginated, Product, Vendor } from '../api/types';
import ProductCard from '../components/ProductCard';
import { initials, storePath } from '../utils/sellers';

/** Seller featured in the "New on Mint+" band. Hidden if that seller has no shop page. */
const SPOTLIGHT_SLUG = 'sripad';
const SELLER_PORTAL = 'https://seller.mintplus.co.in';

/** Full-bleed band: breaks out of Layout's centred max-w-6xl column to the screen edges. */
const BLEED = 'relative left-1/2 w-screen -translate-x-1/2';

// Soft tile colours for the category grid, used in order.
const TILE_COLOURS = ['#fde4d0', '#e6f2d9', '#fbe3e8', '#e3eefa', '#f3e8fd', '#fff1c7'];

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [best, setBest] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [cats, top, latest, sellers] = await Promise.all([
          api.get<Category[]>('catalog/categories'),
          api.get<Paginated<Product>>('catalog/products?topSelling=true&limit=12'),
          api.get<Paginated<Product>>('catalog/products?limit=24'),
          // The seller list is optional: an older API without it just hides the seller row.
          api.get<Vendor[]>('catalog/vendors').catch(() => [] as Vendor[]),
        ]);
        setCategories(cats.filter((c) => (c.productCount ?? 0) > 0).sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0)));
        setVendors(sellers.filter((v) => v.productCount > 0));
        // Top sellers first, topped up with the newest products; in-stock ahead of out-of-stock.
        const seen = new Set<string>();
        const merged = [...top.items, ...latest.items].filter((p) => !seen.has(p.id) && seen.add(p.id));
        setBest(merged.sort((a, b) => Number(a.outOfStock) - Number(b.outOfStock)).slice(0, 12));
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  if (isLoading) return <p className="py-10 text-center text-slate-400">Loading…</p>;

  const spotlight = vendors.find((v) => v.slug === SPOTLIGHT_SLUG);
  const totalProducts = categories.reduce((sum, c) => sum + (c.productCount ?? 0), 0);

  return (
    <div className="-mt-6 space-y-12 pb-4">
      <Hero sellerCount={vendors.length} productCount={totalProducts} />

      {vendors.length > 0 && (
        <section id="sellers">
          <SectionHead title="Shop by seller" />
          <div className="flex gap-5 overflow-x-auto pb-2 sm:gap-8">
            {vendors.map((v) => (
              <SellerBubble key={v.id} vendor={v} isNew={v.slug === SPOTLIGHT_SLUG} />
            ))}
            <a href="#sell" className="flex w-24 flex-shrink-0 flex-col items-center gap-2 text-center">
              <span className="flex h-[88px] w-[88px] items-center justify-center rounded-full border-2 border-dashed border-slate-300 bg-white text-3xl text-brand-500">+</span>
              <span className="text-sm font-bold text-slate-900">Sell here</span>
              <span className="-mt-1.5 text-xs text-slate-500">Join as a seller</span>
            </a>
          </div>
        </section>
      )}

      <section id="best">
        <SectionHead title="Best sellers this week" link={{ to: '/search', label: 'See all' }} />
        <div className="grid auto-cols-[minmax(165px,46%)] grid-flow-col gap-3 overflow-x-auto pb-2 sm:auto-cols-[minmax(200px,1fr)] sm:gap-4">
          {best.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <section>
        <SectionHead title="Shop by category" link={{ to: '/search', label: 'All products' }} />
        <CategoryBento categories={categories} />
      </section>

      {spotlight && <Spotlight vendor={spotlight} />}

      <section className="grid gap-4 md:grid-cols-3">
        {TRUST.map((t) => (
          <div key={t.title} className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                <path d={t.icon} />
              </svg>
            </span>
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900">{t.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{t.text}</p>
            </div>
          </div>
        ))}
      </section>

      <SellBand />
    </div>
  );
}

function Hero({ sellerCount, productCount }: { sellerCount: number; productCount: number }) {
  return (
    <section className={`${BLEED} overflow-hidden bg-brand-500 text-white`}>
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-[1.05fr_1fr] md:py-14">
        <div className="min-w-0">
          <span className="inline-block rounded-full bg-white/15 px-3.5 py-1.5 text-sm font-semibold">Fresh from local makers</span>
          <h1 className="mt-4 text-[34px] font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            Wood-pressed oils, homemade foods and more, from sellers you can trust
          </h1>
          <p className="mt-4 max-w-xl text-[17px] text-brand-100">
            Mint+ brings together small producers from across Tamil Nadu. Every product is checked by our team before it goes
            live, and the price you see is the price you pay.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#best" className="rounded-full bg-white px-6 py-3 font-bold text-brand-600 hover:bg-brand-50">
              Shop best sellers
            </a>
            <a href="#sellers" className="rounded-full border-2 border-white/55 px-6 py-3 font-bold text-white hover:bg-white/10">
              Meet the sellers
            </a>
          </div>
          {productCount > 0 && (
            <div className="mt-8 flex flex-wrap gap-7 text-sm text-brand-100">
              {sellerCount > 0 && <Stat value={String(sellerCount)} label={sellerCount === 1 ? 'seller' : 'sellers'} />}
              <Stat value={String(productCount)} label="products" />
              <Stat value="Tax incl." label="one clear price" />
            </div>
          )}
        </div>

        <div className="relative mx-auto aspect-[1.15] w-full max-w-[480px]" aria-hidden>
          <div className="absolute inset-x-[4%] bottom-0 top-[10%] rounded-[36px] bg-white shadow-[0_30px_60px_rgba(0,30,50,0.3)]" />
          <img src="/home/coco1.webp" alt="" className="absolute bottom-[8%] left-[8%] w-[30%] mix-blend-multiply" />
          <img src="/home/gn1.webp" alt="" className="absolute bottom-[8%] left-[27%] z-10 w-[40%] mix-blend-multiply" />
          <img src="/home/lamp1.webp" alt="" className="absolute bottom-[8%] left-[58%] w-[26%] mix-blend-multiply" />
          <div className="absolute right-0 top-0 w-[40%] rotate-[4deg] overflow-hidden rounded-2xl border-[5px] border-white shadow-[0_14px_30px_rgba(0,30,50,0.3)]">
            <img src="/home/tomato-thokku.webp" alt="" className="aspect-[4/3] w-full object-cover" />
          </div>
          <PriceTag className="left-0 top-[16%]" name="Groundnut oil 1 L" pay="₹290" mrp="₹320" />
          <PriceTag className="bottom-[14%] right-[2%]" name="Tomato thokku 500 g" pay="₹225" />
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <span>
      <b className="block text-[22px] text-white">{value}</b>
      {label}
    </span>
  );
}

function PriceTag({ className, name, pay, mrp }: { className: string; name: string; pay: string; mrp?: string }) {
  return (
    <div className={`absolute z-20 rounded-2xl bg-white px-3.5 py-2.5 text-[13px] leading-tight text-slate-900 shadow-[0_12px_30px_rgba(0,30,50,0.25)] ${className}`}>
      {name}
      <br />
      <b className="text-[17px]">{pay}</b> {mrp && <s className="text-slate-400">{mrp}</s>}
    </div>
  );
}

function SectionHead({ title, link }: { title: string; link?: { to: string; label: string } }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <h2 className="text-2xl font-extrabold leading-tight text-slate-900 sm:text-[28px]">{title}</h2>
      {link && (
        <Link to={link.to} className="whitespace-nowrap text-sm font-bold text-brand-600 hover:underline">
          {link.label}
        </Link>
      )}
    </div>
  );
}

function SellerBubble({ vendor, isNew }: { vendor: Vendor; isNew: boolean }) {
  const logo = resolveImageUrl(vendor.logoUrl);
  return (
    <Link to={storePath(vendor)} className="flex w-24 flex-shrink-0 flex-col items-center gap-2 text-center">
      <span
        className="relative h-[88px] w-[88px] rounded-full p-1"
        style={{ background: isNew ? 'conic-gradient(#c8251d,#f59e0b,#c8251d)' : 'conic-gradient(#0369a1,#7cc4f0,#0369a1)' }}
      >
        <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[3px] border-white bg-white text-xl font-extrabold text-brand-600">
          {logo ? <img src={logo} alt="" className="w-[86%] object-contain" /> : initials(vendor.name)}
        </span>
        {isNew && (
          <em className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-lg bg-offer-500 px-2 text-[11px] font-bold not-italic text-white">New</em>
        )}
      </span>
      <span className="line-clamp-2 text-sm font-bold leading-tight text-slate-900">{vendor.name}</span>
      <span className="-mt-1.5 text-xs text-slate-500">
        {vendor.productCount} product{vendor.productCount === 1 ? '' : 's'}
      </span>
    </Link>
  );
}

function CategoryBento({ categories }: { categories: Category[] }) {
  const [first, ...rest] = categories;
  const small = rest.slice(0, 4);
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-[200px_200px]">
      {first && (
        <Link
          to={`/category/${first.id}`}
          className="relative col-span-2 flex min-h-[220px] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#ffd76a] to-[#f6a823] p-6 text-slate-900 lg:row-span-2"
        >
          <div className="relative z-10 max-w-[55%]">
            <h3 className="text-[26px] font-extrabold leading-tight sm:text-4xl">{first.name}</h3>
            <p className="mt-1.5 text-sm opacity-85">{first.productCount} products to choose from</p>
          </div>
          <span className="relative z-10 text-sm font-extrabold">Shop now →</span>
          {first.imageUrl && (
            <img src={resolveImageUrl(first.imageUrl)!} alt="" className="absolute -bottom-[4%] right-[2%] w-[48%] mix-blend-multiply" />
          )}
        </Link>
      )}
      {small.map((c, i) => (
        <Link
          key={c.id}
          to={`/category/${c.id}`}
          className="relative flex min-h-[160px] flex-col justify-between overflow-hidden rounded-3xl p-4 text-slate-900 sm:p-5"
          style={{ background: TILE_COLOURS[i % TILE_COLOURS.length] }}
        >
          <div className="relative z-10">
            <h3 className="text-lg font-extrabold leading-tight sm:text-xl">{c.name}</h3>
            <p className="mt-1 text-sm opacity-80">{c.productCount} products</p>
          </div>
          <span className="relative z-10 text-sm font-extrabold">Shop →</span>
          {c.imageUrl && (
            <img src={resolveImageUrl(c.imageUrl)!} alt="" className="absolute -bottom-[6%] -right-[4%] w-[52%] rounded-2xl mix-blend-multiply" />
          )}
        </Link>
      ))}
      {small.length < 4 && <ComingSoonTile />}
    </div>
  );
}

function ComingSoonTile() {
  return (
    <div className="relative flex min-h-[160px] flex-col justify-between overflow-hidden rounded-3xl bg-[#10202f] p-4 text-white sm:p-5">
      <span className="self-start rounded-lg bg-[#7cc4f0] px-2 py-0.5 text-[11px] font-extrabold text-slate-900">Coming soon</span>
      <div className="max-w-[62%]">
        <h3 className="text-lg font-extrabold leading-tight sm:text-xl">Electronics &amp; GPS</h3>
        <p className="mt-1 hidden text-sm text-slate-300 sm:block">Trackers and gadgets from new sellers</p>
      </div>
      <svg viewBox="0 0 120 90" className="absolute right-3 top-3 w-[30%]" aria-hidden>
        <rect x="38" y="6" width="50" height="80" rx="10" fill="#1f3b52" stroke="#7cc4f0" strokeWidth="3" />
        <rect x="45" y="16" width="36" height="52" rx="4" fill="#0b2233" />
        <path d="M63 26c-7 0-12 5-12 11 0 9 12 20 12 20s12-11 12-20c0-6-5-11-12-11z" fill="#c8251d" />
        <circle cx="63" cy="37" r="4.5" fill="#fff" />
        <circle cx="63" cy="77" r="3" fill="#7cc4f0" />
      </svg>
    </div>
  );
}

function Spotlight({ vendor }: { vendor: Vendor }) {
  const logo = resolveImageUrl(vendor.logoUrl);
  return (
    <section className="grid overflow-hidden rounded-[28px] bg-[#fbf6ee] text-[#2a1a10] md:grid-cols-[0.9fr_1.1fr]">
      <div className="flex items-center justify-center bg-white p-6 md:p-8">
        {logo ? <img src={logo} alt={`${vendor.name} logo`} className="max-h-32 md:max-h-48" /> : <span className="text-4xl font-extrabold">{vendor.name}</span>}
      </div>
      <div className="flex flex-col justify-center gap-3.5 p-6 md:p-10">
        <span className="self-start rounded-lg bg-[#7a1c1c] px-2.5 py-0.5 text-xs font-extrabold text-white">New on Mint+</span>
        <h2 className="text-2xl font-extrabold leading-tight text-[#7a1c1c] sm:text-3xl">{vendor.name}</h2>
        {(vendor.about || vendor.tagline) && <p className="text-[15px]">{vendor.about ?? vendor.tagline}</p>}
        <Link to={storePath(vendor)} className="self-start rounded-full bg-[#7a1c1c] px-6 py-3 font-bold text-white hover:bg-[#5e1515]">
          Visit the shop
        </Link>
      </div>
    </section>
  );
}

function SellBand() {
  return (
    <section id="sell" className={`${BLEED} !mb-[-1.5rem] bg-[#10202f] text-white`}>
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:py-16">
        <div className="min-w-0">
          <h2 className="text-3xl font-extrabold leading-tight sm:text-[40px]">Sell your products on Mint+</h2>
          <p className="mt-3 max-w-lg text-[#b9c8d4]">
            Food makers, home bakers, and electronics and GPS brands: list your products, manage stock and handle orders from
            your phone.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/contact-us" className="rounded-full bg-[#7cc4f0] px-6 py-3 font-bold text-slate-900 hover:bg-[#a5d6f5]">
              Become a seller
            </Link>
            <a href={SELLER_PORTAL} className="rounded-full border-2 border-white/40 px-6 py-3 font-bold text-white hover:bg-white/10">
              Seller sign in
            </a>
          </div>
        </div>
        <div className="grid gap-3">
          {SELL_STEPS.map((s, i) => (
            <div key={s.title} className="flex items-center gap-4 rounded-2xl bg-[#17304a] px-5 py-4">
              <b className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#7cc4f0] text-slate-900">{i + 1}</b>
              <div className="min-w-0">
                <p className="font-semibold">{s.title}</p>
                <p className="text-sm text-[#b9c8d4]">{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const SELL_STEPS = [
  { title: 'Talk to us', text: 'We set up your shop and seller login.' },
  { title: 'Add your products', text: 'Photos, price and stock at seller.mintplus.co.in.' },
  { title: 'Start selling', text: 'We approve each product and it goes live on the website and app.' },
];

const TRUST = [
  { title: 'Approved sellers', text: 'We check every seller and every product before it appears here.', icon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5' },
  { title: 'One clear price', text: 'Taxes are included. You see your savings on MRP on every product.', icon: 'M20 12l-8 8-9-9V3h8zM7.5 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z' },
  { title: 'Track every order', text: 'Updates at each step, from accepted to delivered, on the website and in the app.', icon: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM17 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4z' },
];
