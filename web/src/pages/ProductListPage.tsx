import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Category, Paginated, Product } from '../api/types';
import ProductCard from '../components/ProductCard';

export default function ProductListPage() {
  const { categoryId } = useParams();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';

  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState<Category | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const params = new URLSearchParams({ limit: '40' });
    if (categoryId) params.set('categoryId', categoryId);
    if (query) params.set('search', query);

    Promise.all([
      api.get<Paginated<Product>>(`catalog/products?${params.toString()}`),
      categoryId ? api.get<Category[]>('catalog/categories') : Promise.resolve(null),
    ])
      .then(([result, cats]) => {
        setProducts(result.items);
        setCategory(cats?.find((c) => c.id === categoryId) ?? null);
      })
      .finally(() => setIsLoading(false));
  }, [categoryId, query]);

  const title = category?.name ?? (query ? `Results for "${query}"` : 'All products');

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold text-slate-900">{title}</h1>
      {isLoading ? (
        <p className="py-10 text-center text-slate-400">Loading…</p>
      ) : products.length === 0 ? (
        <p className="py-10 text-center text-slate-400">No products found.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
