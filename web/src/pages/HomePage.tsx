import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, resolveImageUrl } from '../api/client';
import type { Category, Paginated, Product } from '../api/types';
import BannerCarousel from '../components/BannerCarousel';
import ProductCard from '../components/ProductCard';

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
    </div>
  );
}
