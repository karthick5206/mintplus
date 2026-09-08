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
  logoUrl: string | null;
  imageUrls: string[];
  isTopSelling: boolean;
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

export interface UpiPaymentDetails {
  link: string;
  qrCodeDataUrl: string;
  vpa: string;
  payeeName: string;
}

export interface Order {
  id: string;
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
  upiPayment?: UpiPaymentDetails;
}
