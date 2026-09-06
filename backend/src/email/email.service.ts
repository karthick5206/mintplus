import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OtpPurpose } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { InvoiceService } from '../invoices/invoice.service.js';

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
    private readonly invoiceService: InvoiceService,
  ) {}

  async sendOtpEmail(toEmail: string, code: string, purpose: OtpPurpose): Promise<void> {
    await this.send(
      [toEmail],
      SUBJECT_BY_PURPOSE[purpose],
      `<p>Your MintPlus verification code is:</p>
       <p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p>
       <p>This code expires in 5 minutes. If you didn't request this, you can ignore this email.</p>`,
    );
  }

  async sendWelcomeEmail(toEmail: string, name: string): Promise<void> {
    await this.send(
      [toEmail],
      'Welcome to MintPlus!',
      `<p>Hi ${escapeHtml(name)},</p>
       <p>Welcome to MintPlus! Your account has been created with <b>${escapeHtml(toEmail)}</b>.</p>
       <p>Verify your email with the code we just sent you, then start browsing fresh groceries delivered fast.</p>`,
    );
  }

  async notifyAdminNewCustomer(name: string, email: string): Promise<void> {
    await this.sendToAdmins(
      'New customer registered',
      `<p>A new customer signed up:</p>
       <p><b>${escapeHtml(name)}</b> &lt;${escapeHtml(email)}&gt;</p>`,
    );
  }

  async notifyOrderPlaced(customerEmail: string, order: OrderEmailSummary): Promise<void> {
    const invoiceHtml = await this.invoiceService.renderEmailFragment(order.id).catch((error) => {
      this.logger.error(`Failed to render invoice for order ${order.id}: ${(error as Error).message}`);
      return null;
    });
    const invoiceLink = this.invoiceService.mintLink(order.id);
    const itemsHtml = orderItemsHtml(order.items);

    await Promise.all([
      this.send(
        [customerEmail],
        `Order confirmed - #${order.id.slice(0, 8)}`,
        `<p>Thanks for your order! Here's your invoice:</p>
         ${invoiceHtml ?? `${itemsHtml}<p><b>Total: Rs ${order.orderAmount.toFixed(2)}</b> (${order.paymentMode})</p>`}
         <p style="margin-top:16px"><a href="${invoiceLink}" style="color:#db261f">View / download invoice</a></p>
         <p>We'll email you again when your order status changes.</p>`,
      ),
      this.sendToAdmins(
        `New order placed - #${order.id.slice(0, 8)}`,
        `<p>New order from <b>${escapeHtml(customerEmail)}</b>:</p>
         ${itemsHtml}
         <p><b>Total: Rs ${order.orderAmount.toFixed(2)}</b> (${order.paymentMode})</p>
         <p><a href="${invoiceLink}" style="color:#db261f">View invoice</a></p>`,
      ),
    ]);
  }

  async notifyOrderStatusChanged(customerEmail: string, orderId: string, status: string): Promise<void> {
    await Promise.all([
      this.send(
        [customerEmail],
        `Order update - #${orderId.slice(0, 8)}`,
        `<p>Your order <b>#${orderId.slice(0, 8)}</b> is now <b>${escapeHtml(status)}</b>.</p>`,
      ),
      this.sendToAdmins(
        `Order status changed - #${orderId.slice(0, 8)}`,
        `<p>Order <b>#${orderId.slice(0, 8)}</b> for ${escapeHtml(customerEmail)} is now <b>${escapeHtml(status)}</b>.</p>`,
      ),
    ]);
  }

  async notifyOrderCancelled(customerEmail: string, orderId: string, reason: string): Promise<void> {
    const invoiceHtml = await this.invoiceService.renderEmailFragment(orderId).catch((error) => {
      this.logger.error(`Failed to render cancelled invoice for order ${orderId}: ${(error as Error).message}`);
      return null;
    });
    const invoiceLink = this.invoiceService.mintLink(orderId);

    await Promise.all([
      this.send(
        [customerEmail],
        `Order cancelled - #${orderId.slice(0, 8)}`,
        `<p>Your order <b>#${orderId.slice(0, 8)}</b> has been cancelled.</p>
         <p>Reason: ${escapeHtml(reason)}</p>
         ${invoiceHtml ?? ''}
         <p style="margin-top:16px"><a href="${invoiceLink}" style="color:#db261f">View cancelled invoice</a></p>`,
      ),
      this.sendToAdmins(
        `Order cancelled - #${orderId.slice(0, 8)}`,
        `<p>Order <b>#${orderId.slice(0, 8)}</b> for ${escapeHtml(customerEmail)} was cancelled.</p>
         <p>Reason: ${escapeHtml(reason)}</p>
         <p><a href="${invoiceLink}" style="color:#db261f">View cancelled invoice</a></p>`,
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

  private async send(toEmails: string[], subject: string, bodyHtml: string): Promise<void> {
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
      htmlbody: wrapEmailTemplate(subject, bodyHtml),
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

const CURRENT_YEAR = new Date().getFullYear();

/** Wraps every outgoing email in a consistent branded header/footer. */
function wrapEmailTemplate(preheader: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#111827">
  <span style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader)}</span>
  <table role="presentation" width="100%" style="padding:24px 0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden">
          <tr>
            <td style="background:#db261f;padding:20px 32px">
              <span style="font-size:20px;font-weight:700;color:#ffffff">MintPlus</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;font-size:15px;line-height:1.6">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background:#f9fafb;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280">
              <p style="margin:0 0 4px">MintPlus &middot; Fresh groceries, delivered fast</p>
              <p style="margin:0">&copy; ${CURRENT_YEAR} MintPlus. This is an automated message, please do not reply directly to this email.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
