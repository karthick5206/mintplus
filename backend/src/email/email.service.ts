import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OtpPurpose } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

const ZEPTOMAIL_SEND_URL = 'https://api.zeptomail.in/v1.1/email';

const SUBJECT_BY_PURPOSE: Record<OtpPurpose, string> = {
  SIGNUP: 'Verify your MintPlus account',
  LOGIN: 'Your MintPlus sign-in code',
  RESET_PASSWORD: 'Reset your MintPlus password',
};

export interface OrderEmailSummary {
  id: string;
  orderAmount: number;
  paymentMode: string;
  items: { productName: string; quantity: number }[];
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async sendOtpEmail(toEmail: string, code: string, purpose: OtpPurpose): Promise<void> {
    await this.send(
      [toEmail],
      SUBJECT_BY_PURPOSE[purpose],
      `<div style="font-family:sans-serif;font-size:16px">
        <p>Your MintPlus verification code is:</p>
        <p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p>
        <p>This code expires in 5 minutes. If you didn't request this, you can ignore this email.</p>
      </div>`,
    );
  }

  async sendWelcomeEmail(toEmail: string, name: string): Promise<void> {
    await this.send(
      [toEmail],
      'Welcome to MintPlus!',
      `<div style="font-family:sans-serif;font-size:16px">
        <p>Hi ${escapeHtml(name)},</p>
        <p>Welcome to MintPlus! Your account has been created with <b>${escapeHtml(toEmail)}</b>.</p>
        <p>Verify your email with the code we just sent you, then start browsing fresh groceries delivered fast.</p>
      </div>`,
    );
  }

  async notifyAdminNewCustomer(name: string, email: string): Promise<void> {
    await this.sendToAdmins(
      'New customer registered',
      `<div style="font-family:sans-serif;font-size:16px">
        <p>A new customer signed up:</p>
        <p><b>${escapeHtml(name)}</b> &lt;${escapeHtml(email)}&gt;</p>
      </div>`,
    );
  }

  async notifyOrderPlaced(customerEmail: string, order: OrderEmailSummary): Promise<void> {
    const itemsHtml = orderItemsHtml(order.items);
    await Promise.all([
      this.send(
        [customerEmail],
        `Order confirmed - #${order.id.slice(0, 8)}`,
        `<div style="font-family:sans-serif;font-size:16px">
          <p>Thanks for your order! Here's a summary:</p>
          ${itemsHtml}
          <p><b>Total: ₹${order.orderAmount.toFixed(2)}</b> (${order.paymentMode})</p>
          <p>We'll email you again when your order status changes.</p>
        </div>`,
      ),
      this.sendToAdmins(
        `New order placed - #${order.id.slice(0, 8)}`,
        `<div style="font-family:sans-serif;font-size:16px">
          <p>New order from <b>${escapeHtml(customerEmail)}</b>:</p>
          ${itemsHtml}
          <p><b>Total: ₹${order.orderAmount.toFixed(2)}</b> (${order.paymentMode})</p>
        </div>`,
      ),
    ]);
  }

  async notifyOrderStatusChanged(customerEmail: string, orderId: string, status: string): Promise<void> {
    await Promise.all([
      this.send(
        [customerEmail],
        `Order update - #${orderId.slice(0, 8)}`,
        `<div style="font-family:sans-serif;font-size:16px">
          <p>Your order <b>#${orderId.slice(0, 8)}</b> is now <b>${escapeHtml(status)}</b>.</p>
        </div>`,
      ),
      this.sendToAdmins(
        `Order status changed - #${orderId.slice(0, 8)}`,
        `<div style="font-family:sans-serif;font-size:16px">
          <p>Order <b>#${orderId.slice(0, 8)}</b> for ${escapeHtml(customerEmail)} is now <b>${escapeHtml(status)}</b>.</p>
        </div>`,
      ),
    ]);
  }

  async notifyOrderCancelled(customerEmail: string, orderId: string, reason: string): Promise<void> {
    await Promise.all([
      this.send(
        [customerEmail],
        `Order cancelled - #${orderId.slice(0, 8)}`,
        `<div style="font-family:sans-serif;font-size:16px">
          <p>Your order <b>#${orderId.slice(0, 8)}</b> has been cancelled.</p>
          <p>Reason: ${escapeHtml(reason)}</p>
        </div>`,
      ),
      this.sendToAdmins(
        `Order cancelled - #${orderId.slice(0, 8)}`,
        `<div style="font-family:sans-serif;font-size:16px">
          <p>Order <b>#${orderId.slice(0, 8)}</b> for ${escapeHtml(customerEmail)} was cancelled.</p>
          <p>Reason: ${escapeHtml(reason)}</p>
        </div>`,
      ),
    ]);
  }

  private async sendToAdmins(subject: string, html: string): Promise<void> {
    const admins = await this.prisma.adminUser.findMany({ select: { email: true } });
    if (admins.length === 0) return;
    await this.send(
      admins.map((a) => a.email),
      subject,
      html,
    );
  }

  private async send(toEmails: string[], subject: string, htmlbody: string): Promise<void> {
    const token = this.config.get<string>('ZEPTOMAIL_TOKEN');
    const fromAddress = this.config.get<string>('ZEPTOMAIL_FROM_EMAIL');
    if (!token || !fromAddress) {
      this.logger.warn('ZeptoMail is not configured (ZEPTOMAIL_TOKEN/ZEPTOMAIL_FROM_EMAIL) -- skipping send');
      return;
    }

    const body = {
      from: { address: fromAddress, name: this.config.get<string>('ZEPTOMAIL_FROM_NAME', 'MintPlus') },
      to: toEmails.map((email) => ({ email_address: { address: email } })),
      subject,
      htmlbody,
    };

    try {
      const response = await fetch(ZEPTOMAIL_SEND_URL, {
        method: 'POST',
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const text = await response.text();
        this.logger.error(`ZeptoMail send failed (${response.status}): ${text}`);
        return;
      }
      this.logger.log(`Email "${subject}" sent to ${toEmails.join(', ')} via ZeptoMail`);
    } catch (error) {
      // Never let an email-provider outage block auth/order flows.
      this.logger.error(`ZeptoMail request threw: ${(error as Error).message}`);
    }
  }
}

function orderItemsHtml(items: { productName: string; quantity: number }[]): string {
  const rows = items.map((item) => `<li>${escapeHtml(item.productName)} x${item.quantity}</li>`).join('');
  return `<ul>${rows}</ul>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
