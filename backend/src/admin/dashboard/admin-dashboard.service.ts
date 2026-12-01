import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toNumber } from '../../common/decimal.mapper.js';
import { financialYearLabel } from '../../orders/order-number.util.js';

const SALES_HISTORY_DAYS = 14;
const LATEST_ORDERS_LIMIT = 10;
const TOP_LIST_LIMIT = 10;

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary() {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - (SALES_HISTORY_DAYS - 1));
    since.setUTCHours(0, 0, 0, 0);

    const [
      totalCustomers,
      totalOrders,
      revenueAgg,
      recentOrders,
      latestOrders,
      orderStatusGroups,
      paymentModeGroups,
      upiPendingOrders,
      cancelReasonGroups,
      cancelledCount,
      nonCancelledOrderItems,
      slowMovingProducts,
      customerOrderCounts,
      topCustomerGroups,
      referredCustomerCount,
      rewardPointsAgg,
      wishlistNoPurchaseProducts,
      couponTotalAgg,
      couponGroups,
      creditNoteAgg,
      lowStockProducts,
      vendor,
      gstSplitGroups,
      currentFySequence,
    ] = await Promise.all([
      this.prisma.customer.count(),
      this.prisma.order.count(),
      this.prisma.order.aggregate({
        _sum: { orderAmount: true },
        where: { orderStatus: { not: 'CANCELLED' } },
      }),
      this.prisma.order.findMany({
        where: { createdAt: { gte: since }, orderStatus: { not: 'CANCELLED' } },
        select: { createdAt: true, orderAmount: true, gstTotal: true },
      }),
      this.prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: LATEST_ORDERS_LIMIT,
        include: { customer: true },
      }),
      this.prisma.order.groupBy({ by: ['orderStatus'], _count: true }),
      this.prisma.order.groupBy({ by: ['paymentMode'], _count: true, _sum: { orderAmount: true } }),
      this.prisma.order.findMany({
        where: { paymentMode: 'UPI', paymentStatus: 'PENDING' },
        orderBy: { createdAt: 'asc' },
        take: TOP_LIST_LIMIT,
        include: { customer: true },
      }),
      this.prisma.order.groupBy({
        by: ['cancelReason'],
        where: { orderStatus: 'CANCELLED', cancelReason: { not: null } },
        _count: true,
        orderBy: { _count: { cancelReason: 'desc' } },
        take: 5,
      }),
      this.prisma.order.count({ where: { orderStatus: 'CANCELLED' } }),
      this.prisma.orderItem.findMany({
        where: { order: { orderStatus: { not: 'CANCELLED' } } },
        select: { productId: true, quantity: true, price: true, productNameSnapshot: true },
      }),
      this.prisma.product.findMany({
        where: { isActive: true, orderItems: { none: {} } },
        select: { id: true, name: true },
        take: TOP_LIST_LIMIT,
      }),
      this.prisma.order.groupBy({ by: ['customerId'], _count: true }),
      this.prisma.order.groupBy({
        by: ['customerId'],
        where: { orderStatus: { not: 'CANCELLED' } },
        _sum: { orderAmount: true },
        orderBy: { _sum: { orderAmount: 'desc' } },
        take: TOP_LIST_LIMIT,
      }),
      this.prisma.customer.count({ where: { referredByCode: { not: null } } }),
      this.prisma.customer.aggregate({ _sum: { rewardPoints: true } }),
      this.prisma.product.findMany({
        where: { wishlistItems: { some: {} }, orderItems: { none: {} } },
        select: { id: true, name: true, _count: { select: { wishlistItems: true } } },
        orderBy: { wishlistItems: { _count: 'desc' } },
        take: TOP_LIST_LIMIT,
      }),
      this.prisma.order.aggregate({
        _sum: { couponAmount: true },
        where: { orderStatus: { not: 'CANCELLED' }, couponId: { not: null } },
      }),
      this.prisma.order.groupBy({
        by: ['couponId'],
        where: { couponId: { not: null } },
        _count: true,
        _sum: { couponAmount: true },
        orderBy: { _sum: { couponAmount: 'desc' } },
        take: TOP_LIST_LIMIT,
      }),
      this.prisma.creditNote.aggregate({ _sum: { totalAdjustment: true }, _count: true }),
      // Prisma's query builder can't compare two columns of the same row -- raw SQL is the
      // simplest way to ask "where stock is at or below its own threshold".
      this.prisma.$queryRaw<{ id: string; name: string; stock_quantity: number; low_stock_threshold: number }[]>`
        SELECT id, name, stock_quantity, low_stock_threshold FROM products
        WHERE is_active = true AND low_stock_threshold IS NOT NULL AND stock_quantity <= low_stock_threshold
        ORDER BY stock_quantity ASC
        LIMIT ${TOP_LIST_LIMIT}
      `,
      this.prisma.vendor.findFirst({ select: { showGst: true, gstin: true }, orderBy: { createdAt: 'asc' } }),
      this.prisma.order.groupBy({
        by: ['showGst'],
        where: { orderStatus: { not: 'CANCELLED' } },
        _count: true,
        _sum: { orderAmount: true },
      }),
      this.prisma.orderSequence.findUnique({ where: { financialYear: financialYearLabel(new Date()) } }),
    ]);

    // -- 14-day sales + GST buckets --------------------------------------------------------
    const byDay = new Map<string, { total: number; orderCount: number; gstTotal: number }>();
    for (let i = 0; i < SALES_HISTORY_DAYS; i++) {
      const d = new Date(since);
      d.setUTCDate(d.getUTCDate() + i);
      byDay.set(dayKey(d), { total: 0, orderCount: 0, gstTotal: 0 });
    }
    for (const order of recentOrders) {
      const bucket = byDay.get(dayKey(order.createdAt));
      if (bucket) {
        bucket.total += toNumber(order.orderAmount);
        bucket.orderCount += 1;
        bucket.gstTotal += toNumber(order.gstTotal);
      }
    }
    const today = dayKey(new Date());
    const salesPerDay = Array.from(byDay.entries()).map(([date, v]) => ({
      date,
      total: round2(v.total),
      orderCount: v.orderCount,
      gstTotal: round2(v.gstTotal),
    }));

    // -- top-selling / slow-moving products + category revenue -----------------------------
    const salesByProduct = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const item of nonCancelledOrderItems) {
      const entry = salesByProduct.get(item.productId) ?? {
        name: item.productNameSnapshot,
        quantity: 0,
        revenue: 0,
      };
      entry.quantity += item.quantity;
      entry.revenue += toNumber(item.price) * item.quantity;
      salesByProduct.set(item.productId, entry);
    }
    const topSellingProducts = Array.from(salesByProduct.entries())
      .map(([productId, v]) => ({ productId, name: v.name, quantity: v.quantity, revenue: round2(v.revenue) }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, TOP_LIST_LIMIT);

    const soldProductIds = Array.from(salesByProduct.keys());
    const productCategories = soldProductIds.length
      ? await this.prisma.product.findMany({
          where: { id: { in: soldProductIds } },
          select: { id: true, categoryId: true, category: { select: { name: true } } },
        })
      : [];
    const categoryById = new Map(productCategories.map((p) => [p.id, p.category?.name ?? 'Uncategorized']));
    const revenueByCategory = new Map<string, number>();
    for (const [productId, v] of salesByProduct) {
      const categoryName = categoryById.get(productId) ?? 'Uncategorized';
      revenueByCategory.set(categoryName, (revenueByCategory.get(categoryName) ?? 0) + v.revenue);
    }
    const categoryRevenue = Array.from(revenueByCategory.entries())
      .map(([category, revenue]) => ({ category, revenue: round2(revenue) }))
      .sort((a, b) => b.revenue - a.revenue);

    // -- customer segments + top customers --------------------------------------------------
    let newCustomers = 0;
    let returningCustomers = 0;
    for (const group of customerOrderCounts) {
      const count = typeof group._count === 'number' ? group._count : 0;
      if (count > 1) returningCustomers += 1;
      else newCustomers += 1;
    }
    const topCustomerIds = topCustomerGroups.map((g) => g.customerId);
    const topCustomerDetails = topCustomerIds.length
      ? await this.prisma.customer.findMany({
          where: { id: { in: topCustomerIds } },
          select: { id: true, name: true, email: true },
        })
      : [];
    const customerById = new Map(topCustomerDetails.map((c) => [c.id, c]));
    const topCustomers = topCustomerGroups.map((g) => ({
      customerId: g.customerId,
      name: customerById.get(g.customerId)?.name ?? null,
      email: customerById.get(g.customerId)?.email ?? '',
      totalSpend: round2(toNumber(g._sum.orderAmount)),
    }));

    // -- coupon usage -------------------------------------------------------------------------
    const couponIds = couponGroups.map((g) => g.couponId).filter((id): id is string => id !== null);
    const couponDetails = couponIds.length
      ? await this.prisma.coupon.findMany({ where: { id: { in: couponIds } }, select: { id: true, code: true, name: true } })
      : [];
    const couponById = new Map(couponDetails.map((c) => [c.id, c]));
    const topCoupons = couponGroups
      .filter((g) => g.couponId !== null)
      .map((g) => ({
        couponId: g.couponId!,
        code: couponById.get(g.couponId!)?.code ?? '—',
        name: couponById.get(g.couponId!)?.name ?? '—',
        redemptions: typeof g._count === 'number' ? g._count : 0,
        discountGiven: round2(toNumber(g._sum.couponAmount)),
      }));

    return {
      totalCustomers,
      totalOrders,
      totalRevenue: round2(toNumber(revenueAgg._sum.orderAmount ?? 0)),
      todaySales: byDay.get(today)?.total ?? 0,
      todayOrderCount: byDay.get(today)?.orderCount ?? 0,
      averageOrderValue:
        totalOrders - cancelledCount > 0
          ? round2(toNumber(revenueAgg._sum.orderAmount ?? 0) / (totalOrders - cancelledCount))
          : 0,
      salesPerDay,
      latestOrders: latestOrders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        orderAmount: toNumber(order.orderAmount),
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        paymentMode: order.paymentMode,
        createdAt: order.createdAt,
        customer: { name: order.customer.name, email: order.customer.email },
      })),

      orderStatusBreakdown: orderStatusGroups.map((g) => ({
        status: g.orderStatus,
        count: typeof g._count === 'number' ? g._count : 0,
      })),
      paymentModeBreakdown: paymentModeGroups.map((g) => ({
        mode: g.paymentMode,
        count: typeof g._count === 'number' ? g._count : 0,
        revenue: round2(toNumber(g._sum.orderAmount)),
      })),
      upiPendingConfirmation: {
        count: upiPendingOrders.length,
        orders: upiPendingOrders.map((order) => ({
          id: order.id,
          orderNumber: order.orderNumber,
          orderAmount: toNumber(order.orderAmount),
          createdAt: order.createdAt,
          customer: { name: order.customer.name, email: order.customer.email },
        })),
      },
      cancellation: {
        rate: totalOrders > 0 ? round2((cancelledCount / totalOrders) * 100) : 0,
        cancelledCount,
        topReasons: cancelReasonGroups.map((g) => ({
          reason: g.cancelReason ?? 'Unspecified',
          count: typeof g._count === 'number' ? g._count : 0,
        })),
      },
      topSellingProducts,
      slowMovingProducts: slowMovingProducts.map((p) => ({ productId: p.id, name: p.name })),
      categoryRevenue,
      customerSegments: { newCustomers, returningCustomers },
      topCustomers,
      referral: {
        referredCustomers: referredCustomerCount,
        totalRewardPointsBalance: round2(toNumber(rewardPointsAgg._sum.rewardPoints ?? 0)),
      },
      wishlistNoPurchase: wishlistNoPurchaseProducts.map((p) => ({
        productId: p.id,
        name: p.name,
        wishlistCount: p._count.wishlistItems,
      })),
      couponUsage: {
        totalDiscountGiven: round2(toNumber(couponTotalAgg._sum.couponAmount ?? 0)),
        topCoupons,
      },
      creditNotes: {
        count: creditNoteAgg._count,
        totalAmount: round2(toNumber(creditNoteAgg._sum.totalAdjustment ?? 0)),
      },
      lowStockProducts: lowStockProducts.map((p) => ({
        productId: p.id,
        name: p.name,
        stockQuantity: p.stock_quantity,
        lowStockThreshold: p.low_stock_threshold,
      })),

      gstStatus: {
        enabled: vendor?.showGst ?? true,
        gstin: vendor?.gstin ?? null,
      },
      gstSplit: gstSplitGroups.map((g) => ({
        showGst: g.showGst,
        count: typeof g._count === 'number' ? g._count : 0,
        revenue: round2(toNumber(g._sum.orderAmount ?? 0)),
      })),
      currentFinancialYear: {
        label: financialYearLabel(new Date()),
        orderCount: currentFySequence?.lastNumber ?? 0,
      },
    };
  }
}
