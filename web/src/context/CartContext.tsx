import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Product } from '../api/types';

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartTotals {
  subtotal: number;
  gstTotal: number;
  deliveryTotal: number;
  /** True when some item's seller has a delivery rule: delivery is added at checkout. */
  deliveryAtCheckout: boolean;
  grandTotal: number;
  itemCount: number;
}

interface CartContextValue {
  items: CartItem[];
  add: (product: Product, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  totals: CartTotals;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'mintplus_cart_v1';

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function computeTotals(items: CartItem[]): CartTotals {
  let subtotal = 0;
  let gstTotal = 0;
  let deliveryTotal = 0;
  let deliveryAtCheckout = false;
  for (const { product, quantity } of items) {
    const lineAmount = product.price * quantity;
    const taxRate = product.cgst + product.sgst + product.igst;
    subtotal += lineAmount;
    gstTotal += (lineAmount * taxRate) / 100;
    // A seller with a delivery rule charges once per order, depending on the address, so the
    // server works it out at checkout.
    if (product.deliveryNote) deliveryAtCheckout = true;
    else deliveryTotal += product.deliveryCost * quantity;
  }
  return {
    subtotal,
    gstTotal,
    deliveryTotal,
    deliveryAtCheckout,
    grandTotal: subtotal + gstTotal + deliveryTotal,
    itemCount: items.reduce((n, i) => n + i.quantity, 0),
  };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage unavailable (private mode etc.) -- cart just won't persist across reloads
    }
  }, [items]);

  function add(product: Product, quantity = 1) {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) => (i.product.id === product.id ? { ...i, quantity: i.quantity + quantity } : i));
      }
      return [...prev, { product, quantity }];
    });
  }

  function setQuantity(productId: string, quantity: number) {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((i) => i.product.id !== productId);
      return prev.map((i) => (i.product.id === productId ? { ...i, quantity } : i));
    });
  }

  function remove(productId: string) {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }

  function clear() {
    setItems([]);
  }

  return (
    <CartContext.Provider value={{ items, add, setQuantity, remove, clear, totals: computeTotals(items) }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
