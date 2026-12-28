import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, resolveImageUrl } from '../api/client';
import type { Category, Paginated, Product } from '../api/types';
import ProductCard from '../components/ProductCard';

/**
 * Seller page for Yummtumm Delights (/yummtumm).
 * The catalog API has no vendor filter, so the page finds the seller's categories by name:
 * whichever vendor owns the most of these category names is treated as Yummtumm.
 */
const CATEGORY_COPY: Record<string, { blurb: string; fallbackImage: string }> = {
  fruitcakes: {
    blurb: "Eggless, alcohol-free fruit cake, packed with cherries, almonds and pecans.",
    fallbackImage: "/yummtumm/fruit-cake-loaf.jpg",
  },
  cookies: {
    blurb: 'Classic cookies baked fresh, perfect for snacking, sharing and gifting.',
    fallbackImage: '/yummtumm/mark.svg',
  },
  'cup cakes': {
    blurb: 'Soft, fluffy sponge topped with creamy frosting. Made for parties.',
    fallbackImage: '/yummtumm/mark.svg',
  },
  'tea cakes': {
    blurb: 'Rich loaf cakes loaded with fruit and nuts, made for tea time.',
    fallbackImage: '/yummtumm/fruit-cake-closeup.jpg',
  },
};
const CATEGORY_ORDER = ["fruitcakes", "cookies", "cup cakes", "tea cakes"];

const WHY = [
  { title: 'Baked to order', text: 'Every order is baked fresh for you, not pulled from a shelf.', icon: 'oven' },
  { title: 'Real fruit & nuts', text: 'Our fruit cakes are packed with cherries, almonds, pecans and raisins.', icon: 'cherry' },
  { title: 'Made for gifting', text: 'Birthdays, festivals and thank-yous, sorted with one box.', icon: 'gift' },
  { title: 'Delivered by MintPlus', text: 'Pay on delivery or online, and track your order live.', icon: 'truck' },
] as const;

const STEPS = [
  { num: '1', title: 'Pick your treats', text: 'Browse fruitcakes, cookies, cup cakes and tea cakes below.' },
  { num: '2', title: 'Add to cart', text: 'Mix and match. Add a note for gifts or celebrations.' },
  { num: '3', title: 'Pay your way', text: 'Cash on delivery, UPI or online payment.' },
  { num: '4', title: 'Enjoy', text: 'Freshly baked and delivered to your door.' },
];

function Icon({ name }: { name: (typeof WHY)[number]['icon'] }) {
  const common = {
    width: 28,
    height: 28,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (name === 'oven')
    return (
      <svg {...common}>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 9h18M7 6.5h.01M10 6.5h.01" />
        <rect x="7" y="12" width="10" height="5" rx="1" />
      </svg>
    );
  if (name === 'cherry')
    return (
      <svg {...common}>
        <circle cx="7.5" cy="16.5" r="3.5" />
        <circle cx="16.5" cy="17" r="3.5" />
        <path d="M7.5 13c1-4 3.5-7 7-9M16.5 13.5c-.5-3.5-1-6-2-9.5M14.5 4c1.5-.5 3.5 0 5 1.5" />
      </svg>
    );
  if (name === 'gift')
    return (
      <svg {...common}>
        <rect x="3" y="8" width="18" height="4" rx="1" />
        <path d="M5 12v8h14v-8M12 8v12M12 8c-2-4-6-4-6-1.5S10 8 12 8zM12 8c2-4 6-4 6-1.5S14 8 12 8z" />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M2 6h11v10H2zM13 10h4l3 3v3h-7" />
      <circle cx="6" cy="18" r="2" />
      <circle cx="17" cy="18" r="2" />
    </svg>
  );
}

function pickYummtummCategories(all: Category[]): Category[] {
  const wanted = all.filter((c) => CATEGORY_COPY[c.name.trim().toLowerCase()]);
  const byVendor = new Map<string, Category[]>();
  for (const c of wanted) byVendor.set(c.vendorId, [...(byVendor.get(c.vendorId) ?? []), c]);
  const best = [...byVendor.values()].sort((a, b) => b.length - a.length)[0] ?? [];
  return best.sort(
    (a, b) => CATEGORY_ORDER.indexOf(a.name.trim().toLowerCase()) - CATEGORY_ORDER.indexOf(b.name.trim().toLowerCase()),
  );
}

export default function YummtummPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Record<string, Product[]>>({});

  useEffect(() => {
    document.title = 'Yummtumm Delights – Eggless Cakes, Cookies & Cup cakes | MintPlus';
    (async () => {
      try {
        const cats = pickYummtummCategories(await api.get<Category[]>('catalog/categories'));
        setCategories(cats);
        const lists = await Promise.all(
          cats.map((c) =>
            api
              .get<Paginated<Product>>(`catalog/products?categoryId=${c.id}&limit=8`)
              .then((r) => [c.id, r.items] as const)
              .catch(() => [c.id, [] as Product[]] as const),
          ),
        );
        setProducts(Object.fromEntries(lists));
      } catch {
        setCategories([]);
      }
    })();
  }, []);

  const teaCakes =
    categories.find((c) => c.name.trim().toLowerCase() === "fruitcakes") ??
    categories.find((c) => c.name.trim().toLowerCase() === "tea cakes");
  const hasProducts = Object.values(products).some((p) => p.length > 0);

  return (
    <div className="space-y-12 font-yt-body text-yt-cocoa sm:space-y-16">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-yt-cocoa text-yt-cream">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'radial-gradient(circle at 15% 20%, rgba(244,166,188,.35) 0, transparent 40%), radial-gradient(circle at 85% 80%, rgba(232,122,54,.35) 0, transparent 45%)',
          }}
          aria-hidden="true"
        />
        <div className="relative grid items-center gap-8 p-6 sm:p-10 md:grid-cols-[1fr_minmax(0,440px)] md:gap-10">
          <div className="space-y-5">
            <img src="/yummtumm/logo-on-dark.svg" alt="Yummtumm Delights" className="h-12 w-auto sm:h-14" />
            <span className="inline-block rounded-full bg-yt-pink/25 px-3 py-1 text-sm font-bold text-yt-pink">
              Homemade · Eggless · 100% vegetarian
            </span>
            <h1 className="font-yt-display text-4xl font-semibold leading-tight sm:text-5xl">
              Homemade bakes, <span className="text-yt-pink">baked fresh to order</span>
            </h1>
            <p className="max-w-lg text-base font-medium text-[#e8d6c8] sm:text-lg">
              Cookies, cup cakes, tea cakes and fruit cake packed with fruit and nuts. No egg, no alcohol,
              delivered across Chennai by MintPlus.
            </p>
            <ul className="flex flex-wrap gap-2 text-sm font-bold">
              {['No egg', 'No alcohol', 'No maida', 'No white sugar', '100% vegetarian'].map((t) => (
                <li key={t} className="rounded-full border border-yt-cream/30 px-3 py-1">
                  ✓ {t}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#shop"
                className="rounded-full bg-yt-tangerine-dark px-6 py-3 font-bold text-white transition hover:bg-[#9a4415]"
              >
                Shop the bakery
              </a>
              <Link
                to="/contact-us"
                className="rounded-full border-2 border-yt-cream/50 px-6 py-3 font-bold text-yt-cream transition hover:bg-yt-cream hover:text-yt-cocoa"
              >
                Custom order
              </Link>
            </div>
          </div>

          <img
            src="/yummtumm/fruit-cake-loaf.jpg"
            alt="Fruit cake loaf with cherries, almonds and pecans, fresh from the oven"
            className="order-first mx-auto aspect-[4/3] w-full max-w-[440px] rounded-3xl object-cover shadow-xl md:order-none"
          />
        </div>
      </section>

      {/* Categories */}
      <section id="shop" className="scroll-mt-24 space-y-5">
        <div>
          <h2 className="font-yt-display text-3xl font-semibold">Shop the bakery</h2>
          <p className="mt-1 text-yt-muted">Something for every celebration.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(categories.length
            ? categories
            : CATEGORY_ORDER.map((k) => ({ id: '', name: k[0].toUpperCase() + k.slice(1), imageUrl: null }) as Category)
          ).map((c) => {
            const copy = CATEGORY_COPY[c.name.trim().toLowerCase()];
            const card = (
              <>
                <div className="aspect-square overflow-hidden bg-yt-cream">
                  <img
                    src={resolveImageUrl(c.imageUrl) ?? copy.fallbackImage}
                    alt=""
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="space-y-1.5 p-5">
                  <h3 className="font-yt-display text-2xl font-semibold">{c.name}</h3>
                  <p className="text-sm font-medium text-yt-muted">{copy.blurb}</p>
                  {c.id && <span className="inline-block pt-1 font-bold text-yt-tangerine-dark">View all →</span>}
                </div>
              </>
            );
            return c.id ? (
              <Link
                key={c.name}
                to={`/category/${c.id}`}
                className="group overflow-hidden rounded-2xl border border-yt-sand bg-white transition hover:shadow-lg"
              >
                {card}
              </Link>
            ) : (
              <div key={c.name} className="group overflow-hidden rounded-2xl border border-yt-sand bg-white">
                {card}
              </div>
            );
          })}
        </div>
      </section>

      {/* Fruit cake */}
      <section className="overflow-hidden rounded-3xl bg-yt-sand">
        <div className="grid items-center gap-0 md:grid-cols-[2fr_3fr]">
          <img
            src="/yummtumm/fruit-cake-closeup.jpg"
            alt="Close-up of a fruit cake slice with cherries, almonds and pecans"
            className="h-80 w-full object-cover md:h-full md:max-h-[520px]"
          />
          <div className="space-y-4 p-7 sm:p-10">
            <span className="inline-block rounded-full bg-yt-pink/30 px-3 py-1 text-sm font-bold text-yt-cocoa">
              Bestseller
            </span>
            <h2 className="font-yt-display text-3xl font-semibold sm:text-4xl">Fruit cake, packed with goodness</h2>
            <p className="text-lg font-medium text-yt-muted">
              Eggless, alcohol-free loaf cakes packed with glacé cherries, almonds, pecans and raisins. Share one with family, or
              gift a box to friends.
            </p>
            <ul className="grid gap-2 font-bold sm:grid-cols-2">
              {['Loaded with fruit & nuts', 'No egg, no alcohol', 'Ready to gift', 'Perfect with tea or coffee'].map(
                (t) => (
                  <li key={t} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 flex-none rounded-full bg-yt-tangerine" aria-hidden="true" />
                    {t}
                  </li>
                ),
              )}
            </ul>
            <div className="pt-2">
              <Link
                to={teaCakes ? `/category/${teaCakes.id}` : '/contact-us'}
                className="inline-block rounded-full bg-yt-cocoa px-6 py-3 font-bold text-yt-cream transition hover:bg-black"
              >
                {teaCakes ? 'Order fruit cake' : 'Ask about fruit cake'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Products by category */}
      {hasProducts
        ? categories.map((c) =>
            products[c.id]?.length ? (
              <section key={c.id} className="space-y-4">
                <div className="flex items-end justify-between">
                  <h2 className="font-yt-display text-2xl font-semibold sm:text-3xl">{c.name}</h2>
                  <Link to={`/category/${c.id}`} className="font-bold text-yt-tangerine-dark hover:underline">
                    See all
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {products[c.id].map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            ) : null,
          )
        : categories.length > 0 && (
            <section className="rounded-2xl border-2 border-dashed border-yt-cookie bg-yt-cream p-8 text-center">
              <h2 className="font-yt-display text-2xl font-semibold">Fresh batches coming soon</h2>
              <p className="mx-auto mt-2 max-w-md font-medium text-yt-muted">
                Our fruitcakes, cookies, cup cakes and tea cakes will appear here shortly. Want something now? Send us a custom
                order request.
              </p>
              <Link
                to="/contact-us"
                className="mt-4 inline-block rounded-full bg-yt-tangerine-dark px-6 py-3 font-bold text-white hover:bg-[#9a4415]"
              >
                Request a custom order
              </Link>
            </section>
          )}

      {/* Why */}
      <section className="space-y-5">
        <h2 className="font-yt-display text-3xl font-semibold">Why Yummtumm</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map((w) => (
            <div key={w.title} className="space-y-2 rounded-2xl bg-yt-cream p-6">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-yt-tangerine text-white">
                <Icon name={w.icon} />
              </span>
              <h3 className="font-yt-display text-xl font-semibold">{w.title}</h3>
              <p className="text-sm font-medium text-yt-muted">{w.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How to order */}
      <section className="space-y-5">
        <h2 className="font-yt-display text-3xl font-semibold">How to order</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.num} className="space-y-2 rounded-2xl border border-yt-sand bg-white p-6">
              <span className="font-yt-display text-4xl font-semibold text-yt-cookie">{s.num}</span>
              <h3 className="font-yt-display text-xl font-semibold">{s.title}</h3>
              <p className="text-sm font-medium text-yt-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Custom orders */}
      <section className="flex flex-col items-start gap-5 rounded-3xl bg-yt-tangerine-dark p-8 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
        <div className="space-y-2">
          <h2 className="font-yt-display text-3xl font-semibold">Planning a celebration?</h2>
          <p className="max-w-xl text-lg font-medium text-white/90">
            Birthdays, anniversaries or office treats: tell us the occasion, flavour and date, and we'll bake
            something special.
          </p>
        </div>
        <Link
          to="/contact-us"
          className="flex-none rounded-full bg-yt-cocoa px-7 py-3.5 font-bold text-yt-cream transition hover:bg-black"
        >
          Request a custom order
        </Link>
      </section>
    </div>
  );
}
