import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, type Customer, type Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { toReviewResponse } from './reviews.mapper.js';
import type { UpsertReviewDto } from './dto/upsert-review.dto.js';

const LIST_INCLUDE = { customer: { select: { name: true } } } satisfies Prisma.ReviewInclude;

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForProduct(productId: string, page = 1, limit = 20) {
    const where = { productId, isHidden: false };
    const [reviews, total, product] = await Promise.all([
      this.prisma.review.findMany({
        where,
        include: LIST_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.review.count({ where }),
      this.prisma.product.findUnique({ where: { id: productId }, select: { averageRating: true, reviewCount: true } }),
    ]);
    return {
      items: reviews.map(toReviewResponse),
      page,
      limit,
      total,
      summary: {
        averageRating: product?.averageRating ? Number(product.averageRating) : null,
        reviewCount: product?.reviewCount ?? 0,
      },
    };
  }

  /** Whether this customer has a delivered order line for the product -- the "verified purchase"
   * gate for writing a review. A cancelled or still-in-flight order doesn't count. */
  private async hasDeliveredPurchase(customerId: string, productId: string): Promise<boolean> {
    const item = await this.prisma.orderItem.findFirst({
      where: {
        productId,
        order: { customerId },
        vendorOrder: { status: OrderStatus.DELIVERED },
      },
      select: { id: true },
    });
    return item !== null;
  }

  async getMine(customer: Customer, productId: string) {
    const [canReview, review] = await Promise.all([
      this.hasDeliveredPurchase(customer.id, productId),
      this.prisma.review.findUnique({
        where: { productId_customerId: { productId, customerId: customer.id } },
        include: LIST_INCLUDE,
      }),
    ]);
    return { canReview, review: review ? toReviewResponse(review) : null };
  }

  async upsert(customer: Customer, productId: string, dto: UpsertReviewDto) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    const eligible = await this.hasDeliveredPurchase(customer.id, productId);
    if (!eligible) {
      throw new ForbiddenException('You can review a product only after it has been delivered to you');
    }

    const saved = await this.prisma.$transaction(async (tx) => {
      const review = await tx.review.upsert({
        where: { productId_customerId: { productId, customerId: customer.id } },
        create: { productId, customerId: customer.id, rating: dto.rating, comment: dto.comment },
        update: { rating: dto.rating, comment: dto.comment },
        include: LIST_INCLUDE,
      });
      await recomputeProductRating(tx, productId);
      return review;
    });

    return toReviewResponse(saved);
  }

  async delete(customer: Customer, productId: string) {
    const existing = await this.prisma.review.findUnique({
      where: { productId_customerId: { productId, customerId: customer.id } },
    });
    if (!existing) {
      throw new NotFoundException('Review not found');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id: existing.id } });
      await recomputeProductRating(tx, productId);
    });
    return { success: true };
  }
}

/** Shared with the admin moderation service -- both create/update/hide/delete paths must keep
 * Product.averageRating/reviewCount in sync the same way. */
export async function recomputeProductRating(tx: Prisma.TransactionClient, productId: string): Promise<void> {
  const agg = await tx.review.aggregate({
    where: { productId, isHidden: false },
    _avg: { rating: true },
    _count: true,
  });
  await tx.product.update({
    where: { id: productId },
    data: {
      averageRating: agg._count > 0 ? agg._avg.rating : null,
      reviewCount: agg._count,
    },
  });
}
