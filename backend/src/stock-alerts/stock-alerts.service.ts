import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from '../email/email.service.js';
import { PushService } from '../push/push.service.js';

@Injectable()
export class StockAlertsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
    private readonly pushService: PushService,
  ) {}

  async mine(customerId: string, productId: string) {
    const alert = await this.prisma.stockAlert.findUnique({
      where: { customerId_productId: { customerId, productId } },
    });
    return { subscribed: alert !== null };
  }

  async subscribe(customerId: string, productId: string) {
    const product = await this.prisma.product.findUnique({ where: { id: productId }, select: { stockQuantity: true } });
    if (!product) {
      throw new BadRequestException('Product not found');
    }
    if (product.stockQuantity > 0) {
      throw new BadRequestException('This product is already in stock');
    }
    await this.prisma.stockAlert.upsert({
      where: { customerId_productId: { customerId, productId } },
      create: { customerId, productId },
      update: {},
    });
    return { subscribed: true };
  }

  async unsubscribe(customerId: string, productId: string) {
    await this.prisma.stockAlert.deleteMany({ where: { customerId, productId } });
    return { subscribed: false };
  }

  /** Fired the moment a product's stock crosses from out-of-stock back to available (see
   * StockMovementResult.crossedIntoStock) -- emails everyone waiting on it, then clears their
   * subscriptions so the next stock-out starts fresh. Called after the stock-changing transaction
   * commits, same as EmailService.notifyLowStock, so an email hiccup never rolls back the stock
   * change itself. */
  async notifySubscribersAndClear(productId: string, productName: string): Promise<void> {
    const alerts = await this.prisma.stockAlert.findMany({
      where: { productId },
      include: { customer: { select: { id: true, email: true, name: true } } },
    });
    if (alerts.length === 0) return;

    await this.emailService.notifyBackInStock(
      productName,
      alerts.map((a) => ({ email: a.customer.email, name: a.customer.name })),
    );
    await Promise.all(
      alerts.map((a) =>
        this.pushService.sendToCustomer(a.customer.id, {
          title: 'Back in stock',
          body: `${productName} is back in stock. Grab it before it sells out again.`,
          data: { productId, type: 'BACK_IN_STOCK' },
        }),
      ),
    );
    await this.prisma.stockAlert.deleteMany({ where: { productId } });
  }
}
