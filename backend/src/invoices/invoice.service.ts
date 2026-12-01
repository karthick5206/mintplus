import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { renderInvoiceDocument, renderInvoiceFragment, type BusinessInfo } from './invoice-template.util.js';
import { signInvoiceToken, verifyInvoiceToken } from './invoice-token.util.js';

@Injectable()
export class InvoiceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** Public so other modules rendering an invoice (e.g. the admin bulk PDF export) use the exact
   * same business letterhead info without duplicating these three config reads. */
  businessInfo(): BusinessInfo {
    return {
      name: this.config.get<string>('BUSINESS_NAME', 'MintPlus'),
      gstin: this.config.get<string>('BUSINESS_GSTIN', ''),
      address: this.config.get<string>('BUSINESS_ADDRESS', ''),
    };
  }

  private async loadOrder(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, customer: true, address: true, creditNotes: { orderBy: { createdAt: 'desc' } } },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  /** Full printable HTML page, served by the public token-gated invoice URL. */
  async renderDocument(orderId: string): Promise<string> {
    const order = await this.loadOrder(orderId);
    return renderInvoiceDocument(order, this.businessInfo());
  }

  /** Invoice content only, embedded inside an order-placed/cancelled email. */
  async renderEmailFragment(orderId: string): Promise<string> {
    const order = await this.loadOrder(orderId);
    return renderInvoiceFragment(order, this.businessInfo());
  }

  /** Short-lived link a customer or admin can open directly (browser or mobile) without an auth header. */
  mintLink(orderId: string): string {
    const secret = this.config.getOrThrow<string>('INVOICE_TOKEN_SECRET');
    const token = signInvoiceToken(orderId, secret);
    const base = this.config.get<string>('APP_BASE_URL', 'http://localhost:3000');
    return `${base}/api/invoices/${orderId}?token=${token}`;
  }

  verifyToken(orderId: string, token: string): boolean {
    const secret = this.config.getOrThrow<string>('INVOICE_TOKEN_SECRET');
    return verifyInvoiceToken(token, orderId, secret);
  }
}
