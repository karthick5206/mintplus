import type { Review } from '@prisma/client';

export function toReviewResponse(review: Review & { customer?: { name: string | null } | null }) {
  return {
    id: review.id,
    productId: review.productId,
    rating: review.rating,
    comment: review.comment,
    customerName: review.customer?.name ?? 'Verified buyer',
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
}
