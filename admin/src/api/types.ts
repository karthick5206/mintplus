export interface AdminInfo {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'STAFF';
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export type OrderStatus = 'PLACED' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED';
export type PaymentMode = 'COD' | 'ONLINE';

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productLogo: string | null;
  cgst: number;
  sgst: number;
  igst: number;
  units: string | null;
  quantity: number;
  price: number;
  mrp: number;
  offerAmount: number;
  deliveryCost: number;
}

export interface AdminOrder {
  id: string;
  addressId: string;
  paymentMode: PaymentMode;
  orderAmount: number;
  gstTotal: number;
  deliveryTotal: number;
  showGst: boolean;
  showDelivery: boolean;
  rewardsUsed: number;
  couponAmount: number;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  invoiceUrl: string | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  customer: { id: string; name: string | null; email: string };
  address: OrderAddress;
}

export interface CreditNote {
  id: string;
  orderId: string;
  sequenceNo: number;
  reason: string;
  taxableAdjustment: number;
  cgstAdjustment: number;
  sgstAdjustment: number;
  igstAdjustment: number;
  totalAdjustment: number;
  createdAt: string;
}

export interface OrderAddress {
  id: string;
  houseNo?: string | null;
  addressLine: string;
  city: string | null;
  district?: string | null;
  state: string | null;
  pincode: string | null;
  landmark?: string | null;
}

export interface Product {
  id: string;
  vendorId: string;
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
  units: string | null;
  hsnCode: string | null;
  logoUrl: string | null;
  imageUrls: string[];
  isTopSelling: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  vendorId: string;
  name: string;
  imageUrl: string | null;
  isActive: boolean;
  _count?: { products: number };
}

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
  createdAt: string;
  updatedAt: string;
}

export interface CustomerDetail extends Customer {
  addresses: Record<string, unknown>[];
  orders: AdminOrder[];
}

export interface SalesDay {
  date: string;
  total: number;
  orderCount: number;
}

export interface DashboardLatestOrder {
  id: string;
  orderAmount: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMode: PaymentMode;
  createdAt: string;
  customer: { name: string | null; email: string };
}

export interface DashboardSummary {
  totalCustomers: number;
  totalOrders: number;
  totalRevenue: number;
  todaySales: number;
  todayOrderCount: number;
  salesPerDay: SalesDay[];
  latestOrders: DashboardLatestOrder[];
}

export interface Banner {
  id: string;
  imageUrl: string;
  title: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  name: string;
  description: string | null;
  minAmount: string;
  maxAmount: string | null;
  offerAmount: string;
  isActive: boolean;
  validFrom: string | null;
  validTo: string | null;
  createdAt: string;
}
