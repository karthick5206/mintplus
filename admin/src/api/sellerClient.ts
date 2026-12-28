import { ApiError } from './client';

/** API client for the seller portal (/seller/...). Kept apart from the admin client: its own
 * token, and a 401 sends the user to the seller sign-in page rather than the admin one. */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';
const TOKEN_KEY = 'mintplus_seller_token';

export function getSellerToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setSellerToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}, isAuthCall = false): Promise<T> {
  const token = getSellerToken();
  const response = await fetch(`${API_BASE_URL}/${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401 && !isAuthCall) {
    setSellerToken(null);
    window.location.href = '/seller/login';
    throw new ApiError('Unauthorized', 401);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({ message: response.statusText }));
    const message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new ApiError(message ?? 'Request failed', response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export const sellerApi = {
  get: <T>(path: string) => request<T>(`seller/${path}`),
  post: <T>(path: string, body?: unknown) =>
    request<T>(`seller/${path}`, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(`seller/${path}`, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  /** Sign-in / password calls: a 401 here is a wrong password, not an expired session. */
  auth: <T>(path: string, body: unknown) =>
    request<T>(`seller/auth/${path}`, { method: 'POST', body: JSON.stringify(body) }, true),
};

export async function sellerUploadImage(file: File): Promise<{ url: string }> {
  const form = new FormData();
  form.append('file', file);
  return request<{ url: string }>('seller/uploads/image', { method: 'POST', body: form });
}

/** The seller API takes one image per request; upload a few in turn for the gallery. */
export async function sellerUploadImages(files: File[]): Promise<{ urls: string[] }> {
  const urls: string[] = [];
  for (const file of files) urls.push((await sellerUploadImage(file)).url);
  return { urls };
}

export interface SellerInfo {
  id: string;
  email: string;
  name: string;
  vendor: {
    id: string;
    name: string;
    contactName: string | null;
    email: string | null;
    phone: string | null;
    gstin: string | null;
    businessAddress: string | null;
    /** false = not GST registered: fixed prices, no GST box in the product form. */
    showGst: boolean;
    deliveryRule: DeliveryRule;
    /** The public shop page fields the seller may edit (slug is set by Mint+). */
    shop: {
      slug: string | null;
      logoUrl: string | null;
      tagline: string | null;
      about: string | null;
      instagram: string | null;
      whatsapp: string | null;
    };
  };
}

/** The seller's delivery charges: one charge per order, free above a limit inside Tamil Nadu
 * (freeDeliveryAbove null = never free), and a courier charge outside Tamil Nadu. */
export interface DeliveryRule {
  deliveryRuleEnabled: boolean;
  deliveryCharge: number;
  freeDeliveryAbove: number | null;
  outsideTnCharge: number;
  /** Smallest order a customer can place from this seller; null = no minimum. */
  minOrderAmount: number | null;
}

export interface SellerOrder {
  id: string;
  orderId: string;
  orderNumber: string;
  status: 'PLACED' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  createdAt: string;
  paymentMode: string;
  paymentStatus: string;
  subtotal: number;
  gstTotal: number;
  deliveryTotal: number;
  total: number;
  cancelReason: string | null;
  customer: { name: string | null; mobile: string | null };
  address: string;
  items: {
    id: string;
    productId: string;
    name: string;
    imageUrl: string | null;
    units: string | null;
    quantity: number;
    price: number;
    gstRate: number;
  }[];
}

export interface SellerDashboard {
  products: { live: number; pending: number; rejected: number; lowStock: number };
  openOrders: number;
  thisMonth: { orders: number; sales: number };
}
