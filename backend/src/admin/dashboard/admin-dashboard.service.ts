import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toNumber } from '../../common/decimal.mapper.js';

const SALES_HISTORY_DAYS = 14;
const LATEST_ORDERS_LIMIT = 10;

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary() {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - (SALES_HISTORY_DAYS - 1));
    since.setUTCHours(0, 0, 0, 0);

    const [totalCustomers, totalOrders, revenueAgg, recentOrders, latestOrders] = await Promise.all([
      this.prisma.customer.count(),
      this.prisma.order.count(),
      this.prisma.order.aggregate({
        _sum: { orderAmount: true },
        where: { orderStatus: { not: 'CANCELLED' } },
      }),
      this.prisma.order.findMany({
        where: { createdAt: { gte: since }, orderStatus: { not: 'CANCELLED' } },
        select: { createdAt: true, orderAmount: true },
      }),
      this.prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: LATEST_ORDERS_LIMIT,
        include: { customer: true },
      }),
    ]);

    const byDay = new Map<string, { total: number; orderCount: number }>();
    for (let i = 0; i < SALES_HISTORY_DAYS; i++) {
      const d = new Date(since);
      d.setUTCDate(d.getUTCDate() + i);
      byDay.set(dayKey(d), { total: 0, orderCount: 0 });
    }
    for (const order of recentOrders) {
      const key = dayKey(order.createdAt);
      const bucket = byDay.get(key);
      if (bucket) {
        bucket.total += toNumber(order.orderAmount);
        bucket.orderCount += 1;
      }
    }

    const today = dayKey(new Date());
    const salesPerDay = Array.from(byDay.entries()).map(([date, v]) => ({
      date,
      total: v.total,
      orderCount: v.orderCount,
    }));

    return {
      totalCustomers,
      totalOrders,
      totalRevenue: toNumber(revenueAgg._sum.orderAmount ?? 0),
      todaySales: byDay.get(today)?.total ?? 0,
      todayOrderCount: byDay.get(today)?.orderCount ?? 0,
      salesPerDay,
      latestOrders: latestOrders.map((order) => ({
        id: order.id,
        orderAmount: toNumber(order.orderAmount),
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        paymentMode: order.paymentMode,
        createdAt: order.createdAt,
        customer: { name: order.customer.name, email: order.customer.email },
      })),
    };
  }
}
