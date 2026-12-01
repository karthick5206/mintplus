/**
 * One-time backfill run between the two multi-vendor migrations: every existing Order predates
 * VendorOrder and was single-vendor by construction (multi-vendor didn't exist yet), so each gets
 * exactly one VendorOrder carrying its existing totals/status, and every OrderItem is pointed at
 * it. Safe to re-run -- orders that already have a VendorOrder are skipped.
 *
 * Uses raw SQL throughout rather than the generated Prisma Client: schema.prisma already declares
 * OrderItem.vendorOrderId as required (the post-migration target shape), so the typed client
 * refuses to even read rows where it's still NULL in the DB -- which is true for every row this
 * script exists to fix. Raw queries bypass that model-shape validation.
 */
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface VendorRow {
  id: string;
}

interface OrderRow {
  id: string;
  order_status: string;
  gst_total: string;
  delivery_total: string;
  cancel_reason: string | null;
  cancelled_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

interface OrderItemRow {
  id: string;
  product_id: string;
  price: string;
  quantity: number;
  vendor_id: string | null;
}

async function main() {
  const vendors = await prisma.$queryRaw<VendorRow[]>`SELECT id FROM vendors ORDER BY created_at ASC LIMIT 1`;
  const fallbackVendorId = vendors[0]?.id;
  if (!fallbackVendorId) {
    throw new Error('No vendor exists -- cannot backfill VendorOrders');
  }

  const orders = await prisma.$queryRaw<OrderRow[]>`
    SELECT o.id, o.order_status, o.gst_total, o.delivery_total, o.cancel_reason, o.cancelled_at, o.created_at, o.updated_at
    FROM orders o
    WHERE NOT EXISTS (SELECT 1 FROM vendor_orders vo WHERE vo.order_id = o.id)
  `;

  let created = 0;
  for (const order of orders) {
    const items = await prisma.$queryRaw<OrderItemRow[]>`
      SELECT oi.id, oi.product_id, oi.price, oi.quantity, p.vendor_id
      FROM order_items oi
      LEFT JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = ${order.id}
    `;
    if (items.length === 0) continue;

    const vendorId = items[0].vendor_id ?? fallbackVendorId;
    const subtotal = items.reduce((sum, item) => sum + parseFloat(String(item.price)) * item.quantity, 0);
    const vendorOrderId = randomUUID();

    await prisma.$executeRaw`
      INSERT INTO vendor_orders (id, order_id, vendor_id, status, subtotal, gst_total, delivery_total, cancel_reason, cancelled_at, created_at, updated_at)
      VALUES (${vendorOrderId}, ${order.id}, ${vendorId}, ${order.order_status}::"OrderStatus", ${subtotal}, ${order.gst_total}::decimal, ${order.delivery_total}::decimal, ${order.cancel_reason}, ${order.cancelled_at}, ${order.created_at}, ${order.updated_at})
    `;
    await prisma.$executeRaw`
      UPDATE order_items SET vendor_order_id = ${vendorOrderId} WHERE order_id = ${order.id}
    `;
    created++;
  }

  const remaining = await prisma.$queryRaw<{ count: bigint }[]>`
    SELECT COUNT(*) AS count FROM order_items WHERE vendor_order_id IS NULL
  `;
  console.log(`Backfilled ${created} VendorOrder(s) for ${orders.length} candidate order(s). Items still unlinked: ${remaining[0].count}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
