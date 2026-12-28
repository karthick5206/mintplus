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
  orderNumber: string | null;
  orderAmount: number;
  paymentMode: string;
  items: { productName: string; quantity: number; productLogo: string | null }[];
}

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  mimeType: string;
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

  async sendAdminPasswordReset(toEmail: string, resetLink: string): Promise<void> {
    await this.send(
      [toEmail],
      'Reset your MintPlus Admin password',
      `<p>A password reset was requested for this CRM account.</p>
       <p style="margin:16px 0"><a href="${resetLink}" style="background:#db261f;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Reset password</a></p>
       <p style="color:#6b7280;font-size:12px">This link expires in 30 minutes. If you didn't request this, you can ignore this email -- your password won't change.</p>`,
    );
  }

  async sendSellerPasswordReset(toEmail: string, resetLink: string): Promise<void> {
    await this.send(
      [toEmail],
      'Reset your Mint+ Seller password',
      `<p>A password reset was requested for your Mint+ seller account.</p>
       <p style="margin:16px 0"><a href="${resetLink}" style="background:#db261f;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600">Reset password</a></p>
       <p style="color:#6b7280;font-size:12px">This link expires in 30 minutes. If you didn't request this, you can ignore this email -- your password won't change.</p>`,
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

    const orderLabel = order.orderNumber ?? order.id.slice(0, 8);
    await Promise.all([
      this.send(
        [customerEmail],
        `Order confirmed - #${orderLabel}`,
        `<p>Thanks for your order! Here's what's on the way:</p>
         ${itemsHtml}
         ${invoiceHtml ?? `<p><b>Total: Rs ${order.orderAmount.toFixed(2)}</b> (${order.paymentMode})</p>`}
         <p style="margin-top:16px"><a href="${invoiceLink}" style="color:#db261f">View / download invoice</a></p>
         <p>We'll email you again when your order status changes.</p>`,
      ),
      this.sendToAdmins(
        `New order placed - #${orderLabel}`,
        `<p>New order from <b>${escapeHtml(customerEmail)}</b>:</p>
         ${itemsHtml}
         <p><b>Total: Rs ${order.orderAmount.toFixed(2)}</b> (${order.paymentMode})</p>
         <p><a href="${invoiceLink}" style="color:#db261f">View invoice</a></p>`,
      ),
    ]);
  }

  /** One email per seller in the order, to the seller's registered email, listing only that
   * seller's items plus the delivery details they need to fulfil it. CC goes to the Mint+ team
   * (VENDOR_ORDER_CC, comma-separated). A seller with no email on file gets nothing -- the team
   * still sees the order through the normal admin email. */
  async notifyVendorsOfOrder(orderId: string): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: { select: { name: true, email: true, mobile: true } },
        address: true,
        vendorOrders: { include: { vendor: { select: { name: true, email: true } }, items: true } },
      },
    });
    if (!order) return;

    const cc = this.config
      .get<string>('VENDOR_ORDER_CC', 'parthanbdl@gmail.com,mintplus.circle@gmail.com')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    const sellerPortal = `${this.config.get<string>('SELLER_PORTAL_URL', 'https://seller.mintplus.co.in')}/seller/orders`;
    const appBaseUrl = this.config.get<string>('APP_BASE_URL', 'http://localhost:3000');
    const orderLabel = order.orderNumber ?? order.id.slice(0, 8);
    const a = order.address;
    const addressText = [a.houseNo, a.addressLine, a.landmark, a.city, a.district, a.state, a.pincode]
      .filter(Boolean)
      .join(', ');
    const money = (n: number) => `Rs ${n.toFixed(2)}`;

    await Promise.all(
      order.vendorOrders.map((vo) => {
        const to = vo.vendor.email?.trim().toLowerCase();
        if (!to) return Promise.resolve();
        const itemsHtml = orderItemsHtml(
          vo.items.map((i) => ({ productName: i.units ? `${i.productNameSnapshot} (${i.units})` : i.productNameSnapshot, quantity: i.quantity, productLogo: i.productLogoSnapshot })),
          appBaseUrl,
        );
        const total = Number(vo.subtotal) + Number(vo.gstTotal) + Number(vo.deliveryTotal);
        return this.send(
          [to],
          `New Mint+ order #${orderLabel} for ${vo.vendor.name}`,
          `<p>Hello ${escapeHtml(vo.vendor.name)},</p>
           <p>You have a new order on Mint+. Please accept it in the seller portal and get it ready.</p>
           ${itemsHtml}
           <p><b>Your order value: ${money(total)}</b> · Payment: ${escapeHtml(order.paymentMode)}</p>
           <p style="margin-top:14px"><b>Deliver to</b><br/>
           ${escapeHtml(order.customer.name ?? 'Customer')}${order.customer.mobile ? ` · ${escapeHtml(order.customer.mobile)}` : ''}<br/>
           ${escapeHtml(addressText)}</p>
           <p style="margin-top:16px"><a href="${sellerPortal}" style="color:#0369a1;font-weight:bold">Open your orders in the seller portal</a></p>`,
          undefined,
          cc.filter((e) => e !== to),
        );
      }),
    );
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

  async notifyOrderCancelled(
    customerEmail: string,
    orderId: string,
    reason: string,
    orderNumber?: string | null,
  ): Promise<void> {
    const invoiceHtml = await this.invoiceService.renderEmailFragment(orderId).catch((error) => {
      this.logger.error(`Failed to render cancelled invoice for order ${orderId}: ${(error as Error).message}`);
      return null;
    });
    const invoiceLink = this.invoiceService.mintLink(orderId);
    const orderLabel = orderNumber ?? orderId.slice(0, 8);

    await Promise.all([
      this.send(
        [customerEmail],
        `Order cancelled - #${orderLabel}`,
        `<p>Your order <b>#${orderLabel}</b> has been cancelled.</p>
         <p>Reason: ${escapeHtml(reason)}</p>
         ${invoiceHtml ?? ''}
         <p style="margin-top:16px"><a href="${invoiceLink}" style="color:#db261f">View cancelled invoice</a></p>`,
      ),
      this.sendToAdmins(
        `Order cancelled - #${orderLabel}`,
        `<p>Order <b>#${orderLabel}</b> for ${escapeHtml(customerEmail)} was cancelled.</p>
         <p>Reason: ${escapeHtml(reason)}</p>
         <p><a href="${invoiceLink}" style="color:#db261f">View cancelled invoice</a></p>`,
      ),
    ]);
  }

  /** Storefront/landing-page "Contact us" form submissions -- always goes to a single fixed
   * inbox (CONTACT_US_EMAIL), separate from the AdminUser notification list, since this is a
   * customer inquiry to be answered by a person, not an operational order/account event.
   * Photos (e.g. of a damaged product) are attached directly to this email rather than stored
   * anywhere -- they have no use beyond the person reading this one message. */
  async sendContactUsMessage(
    name: string,
    email: string,
    message: string,
    attachments?: EmailAttachment[],
  ): Promise<void> {
    const toEmail = this.config.get<string>('CONTACT_US_EMAIL', 'parthanbdl@gmail.com');
    await this.send(
      [toEmail],
      `Contact us: ${name}`,
      `<p>New message from the Contact us form:</p>
       <p><b>Name:</b> ${escapeHtml(name)}<br/>
       <b>Email:</b> ${escapeHtml(email)}</p>
       <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
       ${attachments?.length ? `<p>${attachments.length} photo${attachments.length === 1 ? '' : 's'} attached.</p>` : ''}`,
      attachments,
    );
  }

  /** Fired the moment a product's stock first dips to/below its low-stock threshold (not on
   * every subsequent order against an already-low product -- see StockMovementResult). */
  async notifyLowStock(products: { productName: string; stockQuantity: number; lowStockThreshold: number | null }[]): Promise<void> {
    if (products.length === 0) return;
    const rows = products
      .map(
        (p) =>
          `<tr><td style="padding:4px 12px 4px 0">${escapeHtml(p.productName)}</td><td style="padding:4px 0">${p.stockQuantity} left (threshold ${p.lowStockThreshold})</td></tr>`,
      )
      .join('');
    await this.sendToAdmins(
      `Low stock: ${products.map((p) => p.productName).join(', ')}`,
      `<p>The following product${products.length === 1 ? ' is' : 's are'} running low on stock:</p>
       <table role="presentation" style="border-collapse:collapse">${rows}</table>
       <p style="margin-top:12px">Orders are still being accepted for these -- restock via the CRM when you can.</p>`,
    );
  }

  /** One email per subscriber (never a single call with everyone in `to`) so customers waiting on
   * the same product never see each other's addresses. Fired once, right after the StockAlert
   * rows for this product are read -- the caller deletes them straight after. */
  async notifyBackInStock(productName: string, subscribers: { email: string; name: string | null }[]): Promise<void> {
    for (const subscriber of subscribers) {
      await this.send(
        [subscriber.email],
        `${productName} is back in stock!`,
        `<p>Hi ${escapeHtml(subscriber.name || 'there')},</p>
         <p><b>${escapeHtml(productName)}</b> is back in stock. Grab it before it sells out again.</p>`,
      );
    }
  }

  private async sendToAdmins(subject: string, html: string): Promise<void> {
    // Seller (VENDOR) logins live in the same table but must never receive store-wide mail
    // (every order and customer) -- they get only their own orders via notifyVendorsOfOrder.
    const admins = await this.prisma.adminUser.findMany({
      where: { role: { not: 'VENDOR' } },
      select: { email: true },
    });
    if (admins.length === 0) return;
    await this.send(
      admins.map((a) => a.email),
      subject,
      html,
    );
  }

  private async send(
    toEmails: string[],
    subject: string,
    bodyHtml: string,
    attachments?: EmailAttachment[],
    ccEmails: string[] = [],
  ): Promise<void> {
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
      businessPhone1: this.config.get<string>('BUSINESS_PHONE_1', ''),
      businessPhone2: this.config.get<string>('BUSINESS_PHONE_2', ''),
      businessContactEmail: this.config.get<string>('BUSINESS_CONTACT_EMAIL', ''),
    };

    const body = {
      from: { address: fromAddress, name: this.config.get<string>('ZEPTOMAIL_FROM_NAME', brand.businessName) },
      to: toEmails.map((email) => ({ email_address: { address: email } })),
      ...(ccEmails.length ? { cc: ccEmails.map((email) => ({ email_address: { address: email } })) } : {}),
      subject,
      htmlbody: wrapEmailTemplate(subject, bodyHtml, brand),
      ...(attachments?.length
        ? {
            attachments: attachments.map((a) => ({
              content: a.content.toString('base64'),
              mime_type: a.mimeType,
              name: a.filename,
            })),
          }
        : {}),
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
      this.logger.log(
        `Email "${subject}" sent to ${toEmails.join(', ')}${ccEmails.length ? ` (cc ${ccEmails.join(', ')})` : ''} via ZeptoMail`,
      );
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
  businessPhone1: string;
  businessPhone2: string;
  businessContactEmail: string;
}

/** Wraps every outgoing email in a consistent branded header/footer, driven entirely by the
 * BUSINESS_NAME / BUSINESS_LOGO_URL / BUSINESS_ADDRESS / BUSINESS_PHONE_1 / BUSINESS_PHONE_2 /
 * BUSINESS_CONTACT_EMAIL env vars -- change the look of every email account-wide without
 * touching this template. */
function wrapEmailTemplate(preheader: string, bodyHtml: string, brand: EmailBrand): string {
  const { businessName, logoUrl, businessAddress, businessPhone1, businessPhone2, businessContactEmail } = brand;
  const hasPhone = businessPhone1 || businessPhone2;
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
              ${businessAddress ? `<p style="margin:0 0 10px">${escapeHtml(businessAddress)}</p>` : ''}
              ${
                hasPhone
                  ? `<p style="margin:0 0 6px"><span style="font-weight:600;color:#3a3835">Call for help:</span><br/>
                     ${[businessPhone1, businessPhone2].filter(Boolean).map((phone) => escapeHtml(phone)).join('<br/>')}</p>`
                  : ''
              }
              ${
                businessContactEmail
                  ? `<p style="margin:0 0 10px"><span style="font-weight:600;color:#3a3835">Mail us for information:</span><br/>
                     <a href="mailto:${escapeHtml(businessContactEmail)}" style="color:#db261f">${escapeHtml(businessContactEmail)}</a></p>`
                  : ''
              }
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
