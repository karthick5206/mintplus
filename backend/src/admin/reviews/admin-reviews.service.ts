import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { recomputeProductRating } from '../../reviews/reviews.service.js';

const FULL_INCLUDE = {
  customer: { select: { id: true, name: true, email: true } },
  product: { select: { id: true, name: true } },
} satisfies Prisma.ReviewInclude;

@Injectable()
export class AdminReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(productId?: string, hidden?: boolean) {
    const reviews = await this.prisma.review.findMany({
      where: { productId, ...(hidden !== undefined ? { isHidden: hidden } : {}) },
      include: FULL_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return reviews.map(toAdminReviewResponse);
  }

  async setHidden(id: string, isHidden: boolean) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.review.update({ where: { id }, data: { isHidden } });
      await recomputeProductRating(tx, review.productId);
    });
    const updated = await this.prisma.review.findUniqueOrThrow({ where: { id }, include: FULL_INCLUDE });
    return toAdminReviewResponse(updated);
  }

  async delete(id: string) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id } });
      await recomputeProductRating(tx, review.productId);
    });
    return { success: true };
  }
}

export function toAdminReviewResponse(review: {
  id: string;
  productId: string;
  customerId: string;
  rating: number;
  comment: string | null;
  isHidden: boolean;
  createdAt: Date;
  updatedAt: Date;
  customer: { id: string; name: string | null; email: string };
  product: { id: string; name: string };
}) {
  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    isHidden: review.isHidden,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
    customer: review.customer,
    product: review.product,
  };
}
