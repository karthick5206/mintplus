import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, resolveImageUrl } from '../api/client';
import type { Category, Paginated, Product } from '../api/types';
import BannerCarousel from '../components/BannerCarousel';
import ProductCard from '../components/ProductCard';
import ContactForm from '../components/ContactForm';

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [topSelling, setTopSelling] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [cats, products] = await Promise.all([
          api.get<Category[]>('catalog/categories'),
          api.get<Paginated<Product>>('catalog/products?topSelling=true&limit=12'),
        ]);
        setCategories(cats);
        setTopSelling(products.items);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  if (isLoading) return <p className="py-10 text-center text-slate-400">Loading…</p>;

  return (
    <div className="space-y-8">
      <BannerCarousel />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TRUST_BADGES.map((badge) => (
          <div
            key={badge.title}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-4 text-center"
          >
            <span className="text-2xl">{badge.icon}</span>
            <span className="text-sm font-semibold text-slate-800">{badge.title}</span>
            <span className="text-xs text-slate-500">{badge.text}</span>
          </div>
        ))}
      </section>

      <Link
        to="/yummtumm"
        className="group flex flex-col overflow-hidden rounded-2xl bg-yt-cocoa font-yt-body sm:flex-row sm:items-stretch"
      >
        <img
          src="/yummtumm/fruit-cake-loaf.jpg"
          alt="Fruit cake loaf from Yummtumm Delights"
          className="h-44 w-full object-cover sm:h-auto sm:w-2/5"
        />
        <div className="flex flex-1 flex-col justify-center gap-3 p-6 sm:p-8">
          <span className="w-fit rounded-full bg-yt-pink/25 px-3 py-1 text-xs font-bold uppercase tracking-wider text-yt-pink">
            Featured seller
          </span>
          <img src="/yummtumm/logo-on-dark.svg" alt="Yummtumm Delights" className="h-11 w-fit" />
          <p className="font-yt-display text-2xl font-semibold text-yt-cream">
            Cookies, cup cakes &amp; Christmas fruit cakes, baked fresh to order
          </p>
          <span className="w-fit rounded-full bg-yt-tangerine-dark px-5 py-2.5 font-bold text-white transition group-hover:bg-[#9a4415]">
            Visit the bakery →
          </span>
        </div>
      </Link>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Categories</h2>
          <Link to="/search" className="text-sm font-medium text-brand-500 hover:underline">
            See all
          </Link>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-2">
          {categories.map((category) => {
            const image = resolveImageUrl(category.imageUrl);
            return (
              <Link
                key={category.id}
                to={`/category/${category.id}`}
                className="flex w-20 flex-shrink-0 flex-col items-center gap-1.5 text-center"
              >
                <div className="h-16 w-16 overflow-hidden rounded-full border border-slate-200 bg-slate-50">
                  {image && <img src={image} alt={category.name} className="h-full w-full object-cover" />}
                </div>
                <span className="line-clamp-2 text-xs text-slate-600">{category.name}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold text-slate-900">Top selling</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {topSelling.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="grid items-center gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-2 sm:p-8">
        <img
          src="/marketplace-hero.png"
          alt="A basket of edible oil, cookies, and GPS devices from the MintPlus marketplace"
          className="h-48 w-full rounded-xl object-cover sm:h-full"
        />
        <div>
          <h2 className="text-xl font-bold text-slate-900">A marketplace built on trusted sellers</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            MintPlus brings together a growing network of trusted local sellers -- groceries, household
            essentials, and everyday items -- all hand-picked for quality and held to one consistent
            standard before anything reaches your door.
          </p>
          <Link
            to="/about"
            className="mt-4 inline-block rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Learn more about us
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">Get in touch</h2>
        <p className="mt-2 text-sm text-slate-600">Have a question before you order? Send us a message and we'll get back to you.</p>
        <div className="mt-4 max-w-md">
          <ContactForm />
        </div>
      </section>
    </div>
  );
}

const TRUST_BADGES = [
  { icon: '🌿', title: 'Native & fresh', text: 'Authentic ingredients, sourced with care' },
  { icon: '🚚', title: 'Fast delivery', text: 'Ordered today, delivered to your door' },
  { icon: '💵', title: 'Pay on delivery', text: 'Cash on delivery, no upfront payment' },
  { icon: '🔄', title: 'Easy returns', text: 'Hassle-free returns, no questions asked' },
];
