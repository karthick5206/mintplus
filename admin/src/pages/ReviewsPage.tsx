import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Review } from '../api/types';

type Filter = 'all' | 'visible' | 'hidden';

function Stars({ rating }: { rating: number }) {
  return (
    <span className="tracking-tight text-amber-500" title={`${rating} / 5`}>
      {'★'.repeat(rating)}
      <span className="text-slate-300">{'★'.repeat(5 - rating)}</span>
    </span>
  );
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setIsLoading(true);
    setError(null);
    try {
      const query = filter === 'all' ? '' : `?hidden=${filter === 'hidden'}`;
      setReviews(await api.get<Review[]>(`admin/reviews${query}`));
    } catch {
      setError('Failed to load reviews');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function toggleHidden(review: Review) {
    setBusyId(review.id);
    setError(null);
    try {
      const updated = await api.post<Review>(`admin/reviews/${review.id}/${review.isHidden ? 'unhide' : 'hide'}`);
      setReviews((prev) => prev.map((r) => (r.id === review.id ? updated : r)));
    } catch {
      setError('Failed to update review');
    } finally {
      setBusyId(null);
    }
  }

  async function deleteReview(id: string) {
    if (!confirm('Permanently delete this review? This cannot be undone.')) return;
    setBusyId(id);
    setError(null);
    try {
      await api.delete(`admin/reviews/${id}`);
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setError('Failed to delete review');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-900">Reviews</h1>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as Filter)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        >
          <option value="all">All reviews</option>
          <option value="visible">Visible only</option>
          <option value="hidden">Hidden only</option>
        </select>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Rating</th>
              <th className="px-4 py-3">Comment</th>
              <th className="px-4 py-3">Posted</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            ) : reviews.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  No reviews found.
                </td>
              </tr>
            ) : (
              reviews.map((review) => (
                <tr key={review.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-medium text-slate-800">{review.product.name}</td>
                  <td className="px-4 py-3">
                    <div className="text-slate-800">{review.customer.name ?? '—'}</div>
                    <div className="text-xs text-slate-500">{review.customer.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Stars rating={review.rating} />
                  </td>
                  <td className="max-w-xs px-4 py-3 text-slate-600">{review.comment ?? <span className="text-slate-400">—</span>}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{new Date(review.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    {review.isHidden ? (
                      <span className="text-xs text-red-500">Hidden</span>
                    ) : (
                      <span className="text-xs text-green-600">Visible</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3 text-xs font-medium">
                      <button
                        onClick={() => toggleHidden(review)}
                        disabled={busyId === review.id}
                        className="text-slate-600 hover:underline disabled:opacity-50"
                      >
                        {review.isHidden ? 'Unhide' : 'Hide'}
                      </button>
                      <button
                        onClick={() => deleteReview(review.id)}
                        disabled={busyId === review.id}
                        className="text-red-600 hover:underline disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
