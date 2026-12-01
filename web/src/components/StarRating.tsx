/** Read-only star display, e.g. next to a price on a product card. */
export function StarRating({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const cls = size === 'md' ? 'text-lg' : 'text-xs';
  return (
    <span className={`tracking-tight text-amber-500 ${cls}`}>
      {'★'.repeat(Math.round(rating))}
      <span className="text-slate-300">{'★'.repeat(5 - Math.round(rating))}</span>
    </span>
  );
}

/** Interactive 1-5 star picker for writing/editing a review. */
export function StarRatingInput({ value, onChange }: { value: number; onChange: (rating: number) => void }) {
  return (
    <div className="flex gap-1 text-2xl">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className={star <= value ? 'text-amber-500' : 'text-slate-300'}
          aria-label={`${star} star${star === 1 ? '' : 's'}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
