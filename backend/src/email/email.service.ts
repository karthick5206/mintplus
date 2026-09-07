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
  items: { productName: string; quantity: number; productLogo: string | null }[];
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

  /** Sent right before the account row is anonymized -- this is the last point the customer's
   * real email address exists in the system, so it must fire before that update runs. */
  async notifyAccountDeleted(toEmail: string, name: string | null): Promise<void> {
    const greeting = name ? escapeHtml(name) : 'there';
    await Promise.all([
      this.send(
        [toEmail],
        'Your MintPlus account has been deleted',
        `<p>Hi ${greeting},</p>
         <p>As requested, your MintPlus account and personal data -- profile, saved addresses, and wishlist -- have been permanently deleted.</p>
         <p>Your past orders are kept for tax and accounting records, as required by law, but are no longer linked to any personal profile.</p>
         <p>If this wasn't you, or you'd like to shop with us again, you're welcome to create a new account at any time using this email address.</p>
         <p style="margin-top:16px;color:#6b6864;font-size:13px">This is a one-time confirmation -- you won't receive further emails from this account.</p>`,
      ),
      this.sendToAdmins(
        'Customer deleted their account',
        `<p>A customer deleted their own account:</p>
         <p><b>${greeting}</b> &lt;${escapeHtml(toEmail)}&gt;</p>`,
      ),
    ]);
  }

  async notifyOrderPlaced(customerEmail: string, order: OrderEmailSummary): Promise<void> {
    const invoiceHtml = await this.invoiceService.renderEmailFragment(order.id).catch((error) => {
      this.logger.error(`Failed to render invoice for order ${order.id}: ${(error as Error).message}`);
      return null;
    });
    const invoiceLink = this.invoiceService.mintLink(order.id);
    const appBaseUrl = this.config.get<string>('APP_BASE_URL', 'http://localhost:3000');
    const itemsHtml = orderItemsHtml(order.items, appBaseUrl);

    await Promise.all([
      this.send(
        [customerEmail],
        `Order confirmed - #${order.id.slice(0, 8)}`,
        `<p>Thanks for your order! Here's what's on the way:</p>
         ${itemsHtml}
         ${invoiceHtml ?? `<p><b>Total: Rs ${order.orderAmount.toFixed(2)}</b> (${order.paymentMode})</p>`}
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

    const appBaseUrl = this.config.get<string>('APP_BASE_URL', 'http://localhost:3000');
    const brand: EmailBrand = {
      businessName: this.config.get<string>('BUSINESS_NAME', 'MintPlus'),
      logoUrl: this.config.get<string>('BUSINESS_LOGO_URL') || `${appBaseUrl}/uploads/branding/logo.png`,
      businessAddress: this.config.get<string>('BUSINESS_ADDRESS', ''),
    };

    const body = {
      from: { address: fromAddress, name: this.config.get<string>('ZEPTOMAIL_FROM_NAME', brand.businessName) },
      to: toEmails.map((email) => ({ email_address: { address: email } })),
      subject,
      htmlbody: wrapEmailTemplate(subject, bodyHtml, brand),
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

function orderItemsHtml(items: OrderEmailSummary['items'], appBaseUrl: string): string {
  const rows = items
    .map((item) => {
      const imageUrl = resolveAssetUrl(item.productLogo, appBaseUrl);
      const thumbnail = imageUrl
        ? `<img src="${escapeHtml(imageUrl)}" width="48" height="48" alt="${escapeHtml(item.productName)}" style="display:block;width:48px;height:48px;border-radius:8px;object-fit:cover;border:1px solid #e7e4e1" />`
        : `<div style="width:48px;height:48px;border-radius:8px;background:#f0eeec"></div>`;
      return `
        <tr>
          <td style="padding:6px 12px 6px 0;width:48px">${thumbnail}</td>
          <td style="padding:6px 0;vertical-align:middle;border-bottom:1px solid #f0eeec">
            <div style="font-weight:600;font-size:14px;color:#1c1b1f">${escapeHtml(item.productName)}</div>
            <div style="color:#6b6864;font-size:12.5px">Qty: ${item.quantity}</div>
          </td>
        </tr>`;
    })
    .join('');
  return `<table role="presentation" style="width:100%;border-collapse:collapse;margin:14px 0">${rows}</table>`;
}

/** Product image paths come back as server-relative ("/uploads/products/x.webp") -- an email
 * client has no notion of "relative to this API", so they need the API host prefixed. */
function resolveAssetUrl(path: string | null, appBaseUrl: string): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return `${appBaseUrl}${path}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const CURRENT_YEAR = new Date().getFullYear();

interface EmailBrand {
  businessName: string;
  logoUrl: string;
  businessAddress: string;
}

/** Wraps every outgoing email in a consistent branded header/footer, driven entirely by the
 * BUSINESS_NAME / BUSINESS_LOGO_URL / BUSINESS_ADDRESS env vars -- change the look of every
 * email account-wide without touching this template. */
function wrapEmailTemplate(preheader: string, bodyHtml: string, brand: EmailBrand): string {
  const { businessName, logoUrl, businessAddress } = brand;
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#f0eeec;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1c1b1f">
  <span style="display:none;max-height:0;overflow:hidden">${escapeHtml(preheader)}</span>
  <table role="presentation" width="100%" style="padding:32px 16px">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08)">
          <tr>
            <td style="background:linear-gradient(135deg,#db261f,#a3140f);padding:28px 32px">
              <table role="presentation"><tr>
                <td style="vertical-align:middle">
                  <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(businessName)}" width="44" height="44" style="display:block;border-radius:50%;border:2px solid rgba(255,255,255,0.4)" />
                </td>
                <td style="vertical-align:middle;padding-left:14px">
                  <span style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.3px">${escapeHtml(businessName)}</span>
                </td>
              </tr></table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;font-size:15px;line-height:1.65">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px;background:#f7f5f3;border-top:1px solid #e7e4e1;font-size:12px;line-height:1.6;color:#6b6864">
              <p style="margin:0 0 6px;font-weight:600;color:#3a3835">${escapeHtml(businessName)}</p>
              ${businessAddress ? `<p style="margin:0 0 6px">${escapeHtml(businessAddress)}</p>` : ''}
              <p style="margin:0">&copy; ${CURRENT_YEAR} ${escapeHtml(businessName)}. This is an automated message, please do not reply directly to this email.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
