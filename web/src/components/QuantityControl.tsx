/** "ADD" until the item is in the cart, then a − qty + stepper. Mirrors the app's AddToCartControl. */
export default function QuantityControl({
  quantity,
  productName,
  onAdd,
  onChange,
  size = 'md',
}: {
  quantity: number;
  productName: string;
  onAdd: () => void;
  onChange: (quantity: number) => void;
  size?: 'md' | 'lg';
}) {
  const height = size === 'lg' ? 'h-11' : 'h-9';
  if (quantity <= 0) {
    return (
      <button
        type="button"
        onClick={onAdd}
        aria-label={`Add ${productName} to cart`}
        className={`${height} rounded-xl border-[1.5px] border-brand-500 bg-white px-4 text-sm font-extrabold text-brand-600 hover:bg-brand-50`}
      >
        ADD
      </button>
    );
  }
  return (
    <div className={`${height} flex items-center rounded-xl bg-brand-500 text-white`}>
      <button
        type="button"
        onClick={() => onChange(quantity - 1)}
        aria-label={`Remove one ${productName}`}
        className="h-full w-8 rounded-l-xl text-lg font-bold hover:bg-brand-600"
      >
        −
      </button>
      <span className="w-6 text-center text-sm font-extrabold" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        aria-label={`Add one more ${productName}`}
        className="h-full w-8 rounded-r-xl text-lg font-bold hover:bg-brand-600"
      >
        +
      </button>
    </div>
  );
}
