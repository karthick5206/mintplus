export interface Category {
  id: string;
  vendorId: string;
  name: string;
  imageUrl: string | null;
  productCount: number;
}

export interface Product {
  id: string;
  vendorId: string;
  vendorName: string | null;
  categoryId: string;
  name: string;
  description: string | null;
  price: number;
  mrp: number;
  offerAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  deliveryCost: number;
  /** Seller delivery rule wording; null when the seller charges per product (deliveryCost). */
  deliveryNote?: string | null;
  deliveryInfo?: string | null;
  /** The seller's minimum order (its items' total); null = no minimum. */
  minOrderAmount?: number | null;
  units: string | null;
  logoUrl: string | null;
  imageUrls: string[];
  isTopSelling: boolean;
  lowStock: boolean;
  outOfStock: boolean;
  averageRating: number | null;
  reviewCount: number;
}

export interface Review {
  id: string;
  productId: string;
  rating: number;
  comment: string | null;
  customerName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewList {
  items: Review[];
  page: number;
  limit: number;
  total: number;
  summary: { averageRating: number | null; reviewCount: number };
}

export interface MyReview {
  canReview: boolean;
  review: Review | null;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export type OtpPurpose = 'SIGNUP' | 'LOGIN' | 'RESET_PASSWORD';
export type AddressType = 'HOME' | 'OFFICE' | 'OTHER';
export type PaymentMode = 'COD' | 'ONLINE' | 'UPI';
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED';
export type OrderStatus = 'PLACED' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface Customer {
  id: string;
  email: string;
  mobile: string | null;
  name: string | null;
  profileImageUrl: string | null;
  referralCode: string;
  referredByCode: string | null;
  rewardPoints: string;
  gstin: string | null;
  isOtpVerified: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  customer: Customer;
}

export interface Address {
  id: string;
  houseNo: string | null;
  addressLine: string;
  city: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  landmark: string | null;
  addressType: AddressType;
  isDefault: boolean;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productLogo: string | null;
  units: string | null;
  quantity: number;
  price: number;
  mrp: number;
}

export interface ReorderResult {
  items: { product: Product; quantity: number }[];
  unavailable: string[];
}

export interface UpiPaymentDetails {
  link: string;
  qrCodeDataUrl: string;
  vpa: string;
  payeeName: string;
}

export interface VendorOrder {
  id: string;
  vendorId: string;
  vendorName: string | null;
  status: OrderStatus;
  items: OrderItem[];
}

export interface Order {
  id: string;
  orderNumber: string | null;
  addressId: string;
  paymentMode: PaymentMode;
  orderAmount: number;
  gstTotal: number;
  deliveryTotal: number;
  couponAmount: number;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  cancelReason: string | null;
  createdAt: string;
  items: OrderItem[];
  vendorOrders: VendorOrder[];
  upiPayment?: UpiPaymentDetails;
}

/** Public seller profile from GET catalog/vendors (only approved sellers with a shop page). */
export interface Vendor {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  tagline: string | null;
  about: string | null;
  instagram: string | null;
  whatsapp: string | null;
  productCount: number;
}
