import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { MyReview, Review, ReviewList } from '../api/types';
import { StarRating, StarRatingInput } from './StarRating';

export default function ProductReviews({ productId }: { productId: string }) {
  const { customer } = useAuth();
  const [list, setList] = useState<ReviewList | null>(null);
  const [mine, setMine] = useState<MyReview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setIsLoading(true);
    try {
      const [listResult, mineResult] = await Promise.all([
        api.get<ReviewList>(`reviews/${productId}`),
        customer ? api.get<MyReview>(`reviews/${productId}/mine`) : Promise.resolve(null),
      ]);
      setList(listResult);
      setMine(mineResult);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, customer?.id]);

  function openForm(existing: Review | null) {
    setRating(existing?.rating ?? 5);
    setComment(existing?.comment ?? '');
    setError(null);
    setShowForm(true);
  }

  async function submit() {
    setIsSaving(true);
    setError(null);
    try {
      await api.put(`reviews/${productId}`, { rating, comment: comment.trim() || undefined });
      setShowForm(false);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to save review');
    } finally {
      setIsSaving(false);
    }
  }

  async function removeReview() {
    if (!confirm('Delete your review?')) return;
    setIsSaving(true);
    try {
      await api.delete(`reviews/${productId}`);
      await load();
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) return null;

  return (
    <section className="mt-10 border-t border-slate-200 pt-8">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Ratings & reviews</h2>
        {list && list.summary.reviewCount > 0 && (
          <div className="flex items-center gap-2">
            <StarRating rating={list.summary.averageRating ?? 0} size="md" />
            <span className="text-sm text-slate-500">
              {list.summary.averageRating?.toFixed(1)} ({list.summary.reviewCount})
            </span>
          </div>
        )}
      </div>

      <div className="mt-4">
        {!customer && (
          <p className="text-sm text-slate-500">
            <Link to="/signin" className="font-medium text-brand-500 hover:underline">
              Sign in
            </Link>{' '}
            to write a review after your order is delivered.
          </p>
        )}

        {customer && mine && !showForm && (
          <div>
            {mine.review ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between">
                  <StarRating rating={mine.review.rating} size="md" />
                  <div className="flex gap-3 text-xs font-medium">
                    <button onClick={() => openForm(mine.review)} className="text-brand-500 hover:underline">
                      Edit
                    </button>
                    <button onClick={removeReview} disabled={isSaving} className="text-red-600 hover:underline disabled:opacity-50">
                      Delete
                    </button>
                  </div>
                </div>
                {mine.review.comment && <p className="mt-2 text-sm text-slate-600">{mine.review.comment}</p>}
                <p className="mt-1 text-xs text-slate-400">Your review</p>
              </div>
            ) : mine.canReview ? (
              <button
                onClick={() => openForm(null)}
                className="rounded-lg border border-brand-500 px-4 py-2 text-sm font-medium text-brand-500 hover:bg-brand-50"
              >
                Write a review
              </button>
            ) : (
              <p className="text-sm text-slate-400">You can review this product once your order is delivered.</p>
            )}
          </div>
        )}

        {customer && showForm && (
          <div className="rounded-lg border border-slate-200 p-4">
            <StarRatingInput value={rating} onChange={setRating} />
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Share your experience with this product (optional)"
              className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
            <div className="mt-3 flex gap-2">
              <button
                onClick={submit}
                disabled={isSaving}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
              >
                {isSaving ? 'Saving…' : 'Submit review'}
              </button>
              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 space-y-4">
        {list && list.items.length === 0 && <p className="text-sm text-slate-400">No reviews yet — be the first to share your experience.</p>}
        {list?.items
          .filter((r) => r.id !== mine?.review?.id)
          .map((review) => (
            <div key={review.id} className="border-b border-slate-100 pb-4 last:border-0">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-800">{review.customerName}</span>
                <StarRating rating={review.rating} />
              </div>
              {review.comment && <p className="mt-1.5 text-sm text-slate-600">{review.comment}</p>}
              <p className="mt-1 text-xs text-slate-400">{new Date(review.createdAt).toLocaleDateString()}</p>
            </div>
          ))}
      </div>
    </section>
  );
}
