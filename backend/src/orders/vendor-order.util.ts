import { OrderStatus } from '@prisma/client';

/** Fulfillment progress, in order. CANCELLED is excluded -- it is a terminal side-branch, not a
 * point on this line. */
const PROGRESS: OrderStatus[] = [
  OrderStatus.PLACED,
  OrderStatus.CONFIRMED,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
];

/**
 * Derives the parent Order's status from its VendorOrders. An order isn't DELIVERED until every
 * vendor's slice is (cancelled ones don't count against that); it's only CANCELLED once every
 * vendor's slice is. Otherwise it shows the least-advanced still-active vendor's status, since the
 * customer's order as a whole isn't further along than its slowest active part.
 */
export function rollupOrderStatus(vendorStatuses: OrderStatus[]): OrderStatus {
  const active = vendorStatuses.filter((status) => status !== OrderStatus.CANCELLED);
  if (active.length === 0) return OrderStatus.CANCELLED;
  const minRank = Math.min(...active.map((status) => PROGRESS.indexOf(status)));
  return PROGRESS[minRank];
}
