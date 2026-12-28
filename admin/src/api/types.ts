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
export type PaymentMode = 'COD' | 'ONLINE' | 'UPI';
export type VendorStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED';
export type PurchaseOrderStatus = 'DRAFT' | 'ORDERED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED';
export type ReturnStatus = 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'COMPLETED';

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

export interface VendorOrder {
  id: string;
  vendorId: string;
  vendorName: string | null;
  status: OrderStatus;
  subtotal: number;
  gstTotal: number;
  deliveryTotal: number;
  cancelReason: string | null;
  cancelledAt: string | null;
  /** Refund recorded for a cancelled part of an online-paid order. */
  refundedAmount?: number | null;
  refundedAt?: string | null;
  refundNote?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface AdminOrder {
  id: string;
  orderNumber: string | null;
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
  /** UPI only: the reference the customer's payment note carries ("MintPlus MP1A2B3C4D"). */
  paymentRef?: string | null;
  orderStatus: OrderStatus;
  invoiceUrl: string | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  vendorOrders: VendorOrder[];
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
  approvalStatus?: ProductApproval;
  approvalNote?: string | null;
  stockQuantity: number;
  lowStockThreshold: number | null;
  averageRating: number | null;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
  customer: { id: string; name: string | null; email: string };
  product: { id: string; name: string };
}

export interface Category {
  id: string;
  vendorId: string;
  name: string;
  imageUrl: string | null;
  isActive: boolean;
  _count?: { products: number };
}

export interface Vendor {
  id: string;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  businessAddress: string | null;
  status: VendorStatus;
  showGst: boolean;
  showDelivery: boolean;
  slug: string | null;
  logoUrl: string | null;
  tagline: string | null;
  about: string | null;
  instagram: string | null;
  whatsapp: string | null;
  /** Seller delivery rule. Decimals may arrive as strings from the API. */
  deliveryRuleEnabled?: boolean;
  deliveryCharge?: number | string;
  freeDeliveryAbove?: number | string | null;
  outsideTnCharge?: number | string;
  minOrderAmount?: number | string | null;
  createdAt: string;
  _count?: { products: number; categories: number; sellerLogins?: number };
}

export interface SellerLogin {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export type ProductApproval = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Supplier {
  id: string;
  name: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface PurchaseOrderItem {
  id: string;
  productId: string;
  orderedQty: number;
  receivedQty: number;
  costPrice: number;
  product: { id: string; name: string; logoUrl: string | null; units: string | null };
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  vendorId: string;
  status: PurchaseOrderStatus;
  expectedAt: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  supplier: Supplier;
  vendor: { id: string; name: string };
  items: PurchaseOrderItem[];
}

export interface ReturnItem {
  id: string;
  orderItemId: string;
  quantity: number;
  restock: boolean;
  orderItem: OrderItem;
}

export interface Return {
  id: string;
  orderId: string;
  vendorOrderId: string;
  status: ReturnStatus;
  reason: string;
  refundAmount: number;
  creditNoteId: string | null;
  createdAt: string;
  updatedAt: string;
  items: ReturnItem[];
  vendorOrder: { id: string; vendor: { id: string; name: string } };
  order: { id: string; customer: { id: string; name: string | null; email: string } };
}

export interface InvoiceListRow {
  id: string;
  orderNumber: string | null;
  customerName: string | null;
  customerEmail: string;
  createdAt: string;
  orderAmount: number;
  gstTotal: number;
  paymentMode: PaymentMode;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  cancelReason: string | null;
  cancelledAt: string | null;
  refundAmount: number;
}

export interface GstReportRow {
  hsnCode: string;
  ratePct: number;
  quantity: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
}

export interface GstReport {
  from: string;
  to: string;
  orderCount: number;
  rows: GstReportRow[];
  totals: { taxable: number; cgst: number; sgst: number; igst: number };
}

export interface NonGstSalesRow {
  orderId: string;
  orderNumber: string | null;
  customerName: string | null;
  customerEmail: string;
  createdAt: string;
  orderAmount: number;
  deliveryTotal: number;
}

export interface NonGstSalesReport {
  from: string;
  to: string;
  orderCount: number;
  totalRevenue: number;
  rows: NonGstSalesRow[];
}

export interface VendorSettlementRow {
  vendorId: string;
  vendorName: string;
  orderCount: number;
  grossSales: number;
  cancelledAmount: number;
  refunds: number;
  netPayable: number;
}

export interface VendorSettlementReport {
  from: string;
  to: string;
  rows: VendorSettlementRow[];
}

export interface InventoryValuationRow {
  productId: string;
  name: string;
  vendorName: string;
  stockQuantity: number;
  costPrice: number | null;
  value: number | null;
}

export interface InventoryValuationReport {
  asOf: string;
  totalValue: number;
  rows: InventoryValuationRow[];
}

export interface StockMovementReportRow {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  reason: string;
  referenceType: string | null;
  referenceId: string | null;
  note: string | null;
  createdAt: string;
}

export interface StockMovementReport {
  from: string;
  to: string;
  rows: StockMovementReportRow[];
}

export interface StockMovement {
  id: string;
  productId: string;
  quantity: number;
  reason: 'ORDER_PLACED' | 'ORDER_CANCELLED' | 'PURCHASE_RECEIVED' | 'RETURN_RESTOCKED' | 'MANUAL_ADJUSTMENT';
  referenceType: string | null;
  referenceId: string | null;
  note: string | null;
  createdAt: string;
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
  gstTotal: number;
}

export interface DashboardLatestOrder {
  id: string;
  orderNumber: string | null;
  orderAmount: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMode: PaymentMode;
  createdAt: string;
  customer: { name: string | null; email: string };
}

export interface DashboardPendingUpiOrder {
  id: string;
  orderNumber: string | null;
  orderAmount: number;
  createdAt: string;
  customer: { name: string | null; email: string };
}

export interface DashboardTopProduct {
  productId: string;
  name: string;
  quantity: number;
  revenue: number;
}

export interface DashboardTopCustomer {
  customerId: string;
  name: string | null;
  email: string;
  totalSpend: number;
}

export interface DashboardCoupon {
  couponId: string;
  code: string;
  name: string;
  redemptions: number;
  discountGiven: number;
}

export interface DashboardSummary {
  totalCustomers: number;
  totalOrders: number;
  totalRevenue: number;
  todaySales: number;
  todayOrderCount: number;
  averageOrderValue: number;
  salesPerDay: SalesDay[];
  latestOrders: DashboardLatestOrder[];

  orderStatusBreakdown: { status: OrderStatus; count: number }[];
  paymentModeBreakdown: { mode: PaymentMode; count: number; revenue: number }[];
  upiPendingConfirmation: { count: number; orders: DashboardPendingUpiOrder[] };
  cancellation: { rate: number; cancelledCount: number; topReasons: { reason: string; count: number }[] };
  topSellingProducts: DashboardTopProduct[];
  slowMovingProducts: { productId: string; name: string }[];
  categoryRevenue: { category: string; revenue: number }[];
  customerSegments: { newCustomers: number; returningCustomers: number };
  topCustomers: DashboardTopCustomer[];
  referral: { referredCustomers: number; totalRewardPointsBalance: number };
  wishlistNoPurchase: { productId: string; name: string; wishlistCount: number }[];
  couponUsage: { totalDiscountGiven: number; topCoupons: DashboardCoupon[] };
  creditNotes: { count: number; totalAmount: number };
  lowStockProducts: { productId: string; name: string; stockQuantity: number; lowStockThreshold: number }[];

  gstStatus: { enabled: boolean; gstin: string | null };
  gstSplit: { showGst: boolean; count: number; revenue: number }[];
  currentFinancialYear: { label: string; orderCount: number };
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
