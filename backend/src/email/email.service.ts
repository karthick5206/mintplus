import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OrderStatus, OtpPurpose } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { InvoiceService } from '../invoices/invoice.service.js';

const ZEPTOMAIL_SEND_URL = 'https://api.zeptomail.in/v1.1/email';

const SUBJECT_BY_PURPOSE: Record<OtpPurpose, string> = {
  SIGNUP: 'Verify your Mint+ account',
  LOGIN: 'Your Mint+ sign-in code',
  RESET_PASSWORD: 'Reset your Mint+ password',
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
      `<p>Your Mint+ verification code is:</p>
       <p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p>
       <p>This code expires in 5 minutes. If you didn't request this, you can ignore this email.</p>`,
    );
  }

  async sendAdminPasswordReset(toEmail: string, resetLink: string): Promise<void> {
    await this.send(
      [toEmail],
      'Reset your Mint+ Admin password',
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
      'Welcome to Mint+',
      `<p>Hi ${escapeHtml(name)},</p>
       <p>Welcome to Mint+! Your account has been created with <b>${escapeHtml(toEmail)}</b>.</p>
       <p>Verify your email with the code we just sent you, then explore homemade foods, wood-pressed oils and more from local makers, delivered to your door.</p>`,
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
        'Your Mint+ account has been deleted',
        `<p>Hi ${greeting},</p>
         <p>As requested, your Mint+ account and personal data -- profile, saved addresses, and wishlist -- have been permanently deleted.</p>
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

  /** Customer confirmation (with invoice) plus the admin copy. Items are grouped by seller when
   * the order spans sellers, since each seller packs and delivers its own part separately. */
  async notifyOrderPlaced(customerEmail: string, summary: OrderEmailSummary): Promise<void> {
    const order = await this.loadOrderForEmail(summary.id);
    const invoiceHtml = await this.invoiceService.renderEmailFragment(summary.id).catch((error) => {
      this.logger.error(`Failed to render invoice for order ${summary.id}: ${(error as Error).message}`);
      return null;
    });
    const invoiceLink = this.invoiceService.mintLink(summary.id);
    const orderLabel = summary.orderNumber ?? summary.id.slice(0, 8);
    const multi = (order?.vendorOrders.length ?? 0) > 1;
    const itemsHtml = order ? this.itemsBySellerHtml(order.vendorOrders) : orderItemsHtml(summary.items, this.appBaseUrl());
    const greeting = order?.customer.name ? `Hi ${escapeHtml(order.customer.name)},` : 'Hi,';
    const address = order ? addressText(order.address) : '';

    await Promise.all([
      this.send(
        [customerEmail],
        `Order confirmed: ${orderLabel}`,
        `<p>${greeting}</p>
         <p>Thank you for shopping on Mint+. Your order <b>${escapeHtml(orderLabel)}</b> is confirmed.</p>
         ${multi ? `<p>Your order comes from <b>${order!.vendorOrders.length} sellers</b>. Each seller packs and delivers their items separately, and we'll email you as each one is on its way.</p>` : ''}
         ${itemsHtml}
         ${invoiceHtml ?? `<p><b>Total: ${money(summary.orderAmount)}</b> · ${paymentLabel(summary.paymentMode, order?.paymentStatus)}</p>`}
         ${order && upiUnconfirmed(order) ? `<p style="background:#fff7e6;border-radius:8px;padding:10px 12px">We're checking your UPI payment${order.paymentRef ? ` (reference <b>${escapeHtml(order.paymentRef)}</b>)` : ''}. We'll email you as soon as it's confirmed, and your items are shipped after that.</p>` : ''}
         ${address ? `<p style="margin-top:14px"><b>Delivering to</b><br/>${escapeHtml(address)}</p>` : ''}
         <p style="margin-top:16px">${button(this.orderPageUrl(summary.id), 'Track your order')}
         &nbsp; <a href="${invoiceLink}" style="color:#0a5c96">View / download invoice</a></p>`,
      ),
      this.sendToAdmins(
        `New order ${orderLabel} · ${money(summary.orderAmount)}`,
        `<p>New order from <b>${escapeHtml(order?.customer.name ?? customerEmail)}</b> (${escapeHtml(customerEmail)}${order?.customer.mobile ? `, ${escapeHtml(order.customer.mobile)}` : ''}).</p>
         ${itemsHtml}
         <p><b>Total: ${money(summary.orderAmount)}</b> · ${paymentLabel(summary.paymentMode, order?.paymentStatus)}</p>
         ${order && upiUnconfirmed(order) ? `<p style="background:#fff7e6;border-radius:8px;padding:10px 12px"><b>Check the UPI payment.</b> Look for <b>${money(summary.orderAmount)}</b> with the note <b>MintPlus ${escapeHtml(order.paymentRef ?? '')}</b> in your Paytm business app, then set Payment to <b>SUCCESS</b> for this order in admin.
            Sellers have been told not to ship until then, and they get a "Payment received" email when you do.</p>` : ''}
         ${address ? `<p><b>Deliver to:</b> ${escapeHtml(address)}</p>` : ''}
         <p><a href="${invoiceLink}" style="color:#0a5c96">View invoice</a></p>`,
      ),
    ]);
  }

  /** One email per seller in the order, to the seller's registered email, listing only that
   * seller's items, their delivery charge and the delivery details they need to fulfil it. CC
   * goes to the Mint+ team (VENDOR_ORDER_CC). A seller with no email on file gets nothing. */
  async notifyVendorsOfOrder(orderId: string): Promise<void> {
    const order = await this.loadOrderForEmail(orderId);
    if (!order) return;
    const orderLabel = order.orderNumber ?? order.id.slice(0, 8);
    const address = addressText(order.address);

    await Promise.all(
      order.vendorOrders.map((vo) => {
        const to = vo.vendor.email?.trim().toLowerCase();
        if (!to) return Promise.resolve();
        const items = Number(vo.subtotal) + Number(vo.gstTotal);
        const delivery = Number(vo.deliveryTotal);
        return this.send(
          [to],
          `New order ${orderLabel} for ${vo.vendor.name}`,
          `<p>Hello ${escapeHtml(vo.vendor.name)},</p>
           <p>You have a new Mint+ order. Please <b>accept it in the seller portal</b>, pack it and update the status as you ship and deliver.
           The customer is notified at each step.</p>
           ${this.itemsHtml(vo.items)}
           <table role="presentation" style="border-collapse:collapse;font-size:14px">
             <tr><td style="padding:2px 16px 2px 0">Items</td><td style="text-align:right">${money(items)}</td></tr>
             <tr><td style="padding:2px 16px 2px 0">Delivery</td><td style="text-align:right">${delivery > 0 ? money(delivery) : 'Free'}</td></tr>
             <tr><td style="padding:4px 16px 2px 0;font-weight:700">Order value</td><td style="text-align:right;font-weight:700">${money(items + delivery)}</td></tr>
           </table>
           <p style="margin-top:6px">Payment: ${paymentLabel(order.paymentMode, order.paymentStatus)}</p>
           ${upiUnconfirmed(order) ? `<p style="background:#fff7e6;border-radius:8px;padding:10px 12px"><b>Please don't ship yet.</b> The customer paid by UPI and Mint+ is confirming the payment. You can accept and pack the order now. We'll email you "Payment received, please ship" as soon as it's confirmed.</p>` : ''}
           <p style="margin-top:14px"><b>Deliver to</b><br/>
           ${escapeHtml(order.customer.name ?? 'Customer')}${order.customer.mobile ? ` · ${escapeHtml(order.customer.mobile)}` : ''}<br/>
           ${escapeHtml(address)}</p>
           <p style="margin-top:16px">${button(this.sellerOrdersUrl(), 'Open the order in the seller portal')}</p>`,
          undefined,
          this.vendorCc().filter((e) => e !== to),
        );
      }),
    );
  }

  /** A seller's part of an order moved on (accepted, shipped, delivered). Tells the customer which
   * seller and which items, using the real order number, and returns the matching app
   * notification text. When the change was made by the Mint+ team rather than the seller, the
   * seller is told too, so they aren't surprised. */
  async notifyVendorOrderStatus(
    vendorOrderId: string,
    status: OrderStatus,
    changedBy: 'seller' | 'admin',
  ): Promise<{ title: string; body: string } | null> {
    const vo = await this.prisma.vendorOrder.findUnique({
      where: { id: vendorOrderId },
      include: { vendor: { select: { name: true, email: true } }, items: true, order: { select: { id: true } } },
    });
    if (!vo) return null;
    const order = await this.loadOrderForEmail(vo.order.id);
    if (!order) return null;
    const orderLabel = order.orderNumber ?? order.id.slice(0, 8);
    const seller = vo.vendor.name;
    const text = STATUS_TEXT[status];
    const multi = order.vendorOrders.filter((v) => v.status !== 'CANCELLED').length > 1;
    const greeting = order.customer.name ? `Hi ${escapeHtml(order.customer.name)},` : 'Hi,';

    await Promise.all([
      this.send(
        [order.customer.email],
        `${text.subject(seller)} · Order ${orderLabel}`,
        `<p>${greeting}</p>
         <p>${escapeHtml(text.line(seller))}</p>
         ${this.itemsHtml(vo.items)}
         ${multi ? `<p style="color:#6b6864;font-size:13px">These are the items from ${escapeHtml(seller)} in your order ${escapeHtml(orderLabel)}. Items from other sellers are packed and delivered separately, and you'll get an update for each.</p>` : ''}
         <p style="margin-top:16px">${button(this.orderPageUrl(order.id), 'View your order')}</p>`,
      ),
      this.sendToAdmins(
        `${seller}: order ${orderLabel} is ${STATUS_LABEL[status]}`,
        `<p><b>${escapeHtml(seller)}</b>'s part of order <b>${escapeHtml(orderLabel)}</b> (${escapeHtml(order.customer.name ?? order.customer.email)}) is now <b>${STATUS_LABEL[status]}</b>${changedBy === 'admin' ? ', changed by the Mint+ team' : ''}.</p>`,
      ),
      changedBy === 'admin' && vo.vendor.email
        ? this.send(
            [vo.vendor.email],
            `Order ${orderLabel} marked ${STATUS_LABEL[status]} by Mint+`,
            `<p>Hello ${escapeHtml(seller)},</p>
             <p>The Mint+ team has marked your part of order <b>${escapeHtml(orderLabel)}</b> as <b>${STATUS_LABEL[status]}</b>.</p>
             ${this.itemsHtml(vo.items)}
             <p>${button(this.sellerOrdersUrl(), 'Open the seller portal')}</p>`,
          )
        : Promise.resolve(),
    ]);
    return { title: text.pushTitle, body: text.line(seller).replace(/\.$/, '') + ` (order ${orderLabel}).` };
  }

  /** Some or all of an order's seller parts were cancelled. The customer is told exactly which
   * items are cancelled (and, for a partial cancellation, that the rest continues), each
   * affected seller is told not to ship, and the admins get a copy. Returns the app notification. */
  async notifyCancellation(
    orderId: string,
    vendorOrderIds: string[],
    reason: string,
    cancelledBy: 'customer' | 'admin',
  ): Promise<{ title: string; body: string } | null> {
    const order = await this.loadOrderForEmail(orderId);
    if (!order) return null;
    const orderLabel = order.orderNumber ?? order.id.slice(0, 8);
    const cancelled = order.vendorOrders.filter((vo) => vendorOrderIds.includes(vo.id));
    if (cancelled.length === 0) return null;
    const remaining = order.vendorOrders.filter((vo) => vo.status !== 'CANCELLED');
    const whole = remaining.length === 0;
    const sellers = cancelled.map((vo) => vo.vendor.name).join(', ');
    const paid = order.paymentStatus === 'SUCCESS';
    const greeting = order.customer.name ? `Hi ${escapeHtml(order.customer.name)},` : 'Hi,';
    const reasonLine = cancelledBy === 'customer' ? '' : ` Reason: ${escapeHtml(reason)}`;
    const invoiceLink = this.invoiceService.mintLink(orderId);
    const invoiceHtml = whole
      ? await this.invoiceService.renderEmailFragment(orderId).catch(() => null)
      : null;

    await Promise.all([
      this.send(
        [order.customer.email],
        whole ? `Order cancelled: ${orderLabel}` : `Some items cancelled · Order ${orderLabel}`,
        `<p>${greeting}</p>
         ${whole
           ? `<p>${cancelledBy === 'customer' ? 'As you asked, your' : 'Your'} order <b>${escapeHtml(orderLabel)}</b> has been cancelled.${reasonLine}</p>`
           : `<p>${cancelledBy === 'customer' ? 'As you asked, the' : 'The'} items from <b>${escapeHtml(sellers)}</b> in your order <b>${escapeHtml(orderLabel)}</b> have been cancelled.${reasonLine}</p>`}
         ${this.itemsBySellerHtml(cancelled)}
         ${whole ? '' : `<p>The rest of your order is not affected and will be delivered as planned.</p>`}
         ${paid ? `<p>You paid for this order online. The Mint+ team will contact you about the refund for the cancelled items.</p>` : ''}
         ${invoiceHtml ?? ''}
         <p style="margin-top:16px">${button(this.orderPageUrl(orderId), 'View your order')}
         ${whole ? `&nbsp; <a href="${invoiceLink}" style="color:#0a5c96">View cancelled invoice</a>` : ''}</p>`,
      ),
      ...cancelled.map((vo) => {
        const to = vo.vendor.email?.trim().toLowerCase();
        if (!to) return Promise.resolve();
        return this.send(
          [to],
          `Cancelled: order ${orderLabel} · please don't ship`,
          `<p>Hello ${escapeHtml(vo.vendor.name)},</p>
           <p>Your part of order <b>${escapeHtml(orderLabel)}</b> has been cancelled ${cancelledBy === 'customer' ? 'by the customer' : 'by the Mint+ team'}. <b>Please don't pack or ship these items.</b> Their stock has been added back to your products.</p>
           ${cancelledBy === 'admin' ? `<p>Reason: ${escapeHtml(reason)}</p>` : ''}
           ${this.itemsHtml(vo.items)}
           <p>${button(this.sellerOrdersUrl(), 'Open the seller portal')}</p>`,
          undefined,
          this.vendorCc().filter((e) => e !== to),
        );
      }),
      this.sendToAdmins(
        whole ? `Order cancelled: ${orderLabel}` : `Partly cancelled: ${orderLabel} (${sellers})`,
        `<p>${whole ? 'Order' : `${escapeHtml(sellers)}'s part of order`} <b>${escapeHtml(orderLabel)}</b> for ${escapeHtml(order.customer.name ?? order.customer.email)} was cancelled ${cancelledBy === 'customer' ? 'by the customer' : 'by the Mint+ team'}.</p>
         <p>Reason: ${escapeHtml(reason)}</p>
         ${paid ? '<p><b>This order was paid online: a refund is needed for the cancelled items.</b></p>' : ''}
         <p><a href="${invoiceLink}" style="color:#0a5c96">View invoice</a></p>`,
      ),
    ]);
    return whole
      ? { title: 'Order cancelled', body: `Your order ${orderLabel} has been cancelled.` }
      : { title: 'Some items cancelled', body: `Items from ${sellers} in your order ${orderLabel} have been cancelled. The rest of your order continues.` };
  }

  /** The Mint+ team changed an order: item quantities ('items') or the delivery address
   * ('address'). The customer gets the updated order and total; each affected seller gets their
   * updated items and the (possibly new) delivery address, so nobody packs or ships the old one. */
  async notifyOrderChanged(orderId: string, vendorOrderIds: string[], kind: 'items' | 'address'): Promise<void> {
    const order = await this.loadOrderForEmail(orderId);
    if (!order) return;
    const orderLabel = order.orderNumber ?? order.id.slice(0, 8);
    const active = order.vendorOrders.filter((vo) => vo.status !== 'CANCELLED');
    const affected = active.filter((vo) => vendorOrderIds.includes(vo.id));
    const address = addressText(order.address);
    const greeting = order.customer.name ? `Hi ${escapeHtml(order.customer.name)},` : 'Hi,';
    const what = kind === 'items' ? 'the items in your order' : 'the delivery address for your order';

    await Promise.all([
      this.send(
        [order.customer.email],
        `Your order ${orderLabel} was updated`,
        `<p>${greeting}</p>
         <p>The Mint+ team has updated ${what} <b>${escapeHtml(orderLabel)}</b>. Here's your order now:</p>
         ${this.itemsBySellerHtml(active)}
         <p><b>Total: ${money(Number(order.orderAmount))}</b>${Number(order.deliveryTotal) > 0 ? ` (including ${money(Number(order.deliveryTotal))} delivery)` : ''} · ${paymentLabel(order.paymentMode, order.paymentStatus)}</p>
         <p><b>Delivering to</b><br/>${escapeHtml(address)}</p>
         <p style="color:#6b6864;font-size:13px">If you didn't ask for this change, please contact our team using the details below.</p>
         <p style="margin-top:16px">${button(this.orderPageUrl(order.id), 'View your order')}</p>`,
      ),
      ...affected.map((vo) => {
        const to = vo.vendor.email?.trim().toLowerCase();
        if (!to) return Promise.resolve();
        const items = Number(vo.subtotal) + Number(vo.gstTotal);
        const delivery = Number(vo.deliveryTotal);
        return this.send(
          [to],
          `Updated: order ${orderLabel} · ${kind === 'items' ? 'items changed' : 'new delivery address'}`,
          `<p>Hello ${escapeHtml(vo.vendor.name)},</p>
           <p>The Mint+ team has changed ${kind === 'items' ? 'the items' : 'the delivery address'} for your part of order <b>${escapeHtml(orderLabel)}</b>.
           <b>Please pack and deliver as below</b>, not as in the earlier email.</p>
           ${this.itemsHtml(vo.items)}
           <p>Order value: <b>${money(items + delivery)}</b> (items ${money(items)} + delivery ${delivery > 0 ? money(delivery) : 'free'}) · ${paymentLabel(order.paymentMode, order.paymentStatus)}</p>
           <p><b>Deliver to</b><br/>
           ${escapeHtml(order.customer.name ?? 'Customer')}${order.customer.mobile ? ` · ${escapeHtml(order.customer.mobile)}` : ''}<br/>
           ${escapeHtml(address)}</p>
           <p>${button(this.sellerOrdersUrl(), 'Open the seller portal')}</p>`,
          undefined,
          this.vendorCc().filter((e) => e !== to),
        );
      }),
    ]);
  }

  /** The Mint+ team recorded a refund for a cancelled part of an online-paid order. */
  /** The Mint+ team confirmed (SUCCESS) or rejected (FAILED) a customer's UPI payment. Tells the
   * customer, and tells every seller still handling a part of the order whether to ship. */
  async notifyPaymentStatus(orderId: string, status: 'SUCCESS' | 'FAILED'): Promise<{ title: string; body: string } | null> {
    const order = await this.loadOrderForEmail(orderId);
    if (!order) return null;
    const orderLabel = order.orderNumber ?? order.id.slice(0, 8);
    const amount = money(Number(order.orderAmount));
    const greeting = order.customer.name ? `Hi ${escapeHtml(order.customer.name)},` : 'Hi,';
    const active = order.vendorOrders.filter((vo) => vo.status !== 'CANCELLED' && vo.status !== 'DELIVERED');
    const ok = status === 'SUCCESS';

    await Promise.all([
      this.send(
        [order.customer.email],
        ok ? `Payment received · Order ${orderLabel}` : `We couldn't confirm your payment · Order ${orderLabel}`,
        ok
          ? `<p>${greeting}</p>
             <p>We've received your UPI payment of <b>${amount}</b> for order <b>${escapeHtml(orderLabel)}</b>. Thank you!</p>
             <p>${active.length > 1 ? 'The sellers will now ship your items, and we' : 'The seller will now ship your items, and we'}'ll email you when they're on the way.</p>
             <p style="margin-top:16px">${button(this.orderPageUrl(order.id), 'Track your order')}</p>`
          : `<p>${greeting}</p>
             <p>We couldn't find your UPI payment of <b>${amount}</b> for order <b>${escapeHtml(orderLabel)}</b>${order.paymentRef ? ` (reference ${escapeHtml(order.paymentRef)})` : ''}, so the order is on hold and won't be shipped yet.</p>
             <p>If money was taken from your account, please contact us using the details below with a screenshot of the payment, and we'll sort it out.</p>`,
      ),
      ...active.map((vo) => {
        const to = vo.vendor.email?.trim().toLowerCase();
        if (!to) return Promise.resolve();
        return this.send(
          [to],
          ok ? `Payment received: please ship order ${orderLabel}` : `Payment not received: don't ship order ${orderLabel}`,
          `<p>Hello ${escapeHtml(vo.vendor.name)},</p>
           ${ok
             ? `<p>Mint+ has received the customer's UPI payment for order <b>${escapeHtml(orderLabel)}</b>. <b>Please ship your items now</b> and mark them Shipped in the seller portal.</p>`
             : `<p>Mint+ could not confirm the customer's UPI payment for order <b>${escapeHtml(orderLabel)}</b>. <b>Please don't ship these items.</b> We'll email you again if the payment is found.</p>`}
           ${this.itemsHtml(vo.items)}
           <p style="margin-top:16px">${button(this.sellerOrdersUrl(), 'Open the seller portal')}</p>`,
          undefined,
          this.vendorCc().filter((e) => e !== to),
        );
      }),
    ]);
    return ok
      ? { title: 'Payment received', body: `We've received your payment for order ${orderLabel}. Your items will be shipped soon.` }
      : { title: 'Payment not confirmed', body: `We couldn't confirm your UPI payment for order ${orderLabel}. Please contact us.` };
  }

  async notifyRefund(vendorOrderId: string): Promise<void> {
    const vo = await this.prisma.vendorOrder.findUnique({
      where: { id: vendorOrderId },
      include: { vendor: { select: { name: true } }, items: true, order: { select: { id: true } } },
    });
    if (!vo || vo.refundedAmount == null) return;
    const order = await this.loadOrderForEmail(vo.order.id);
    if (!order) return;
    const orderLabel = order.orderNumber ?? order.id.slice(0, 8);
    const amount = money(Number(vo.refundedAmount));
    const greeting = order.customer.name ? `Hi ${escapeHtml(order.customer.name)},` : 'Hi,';
    await Promise.all([
      this.send(
        [order.customer.email],
        `Refund of ${amount} sent · Order ${orderLabel}`,
        `<p>${greeting}</p>
         <p>We've sent you a refund of <b>${amount}</b> for the cancelled items from ${escapeHtml(vo.vendor.name)} in your order <b>${escapeHtml(orderLabel)}</b>.</p>
         ${vo.refundNote ? `<p>${escapeHtml(vo.refundNote)}</p>` : ''}
         ${this.itemsHtml(vo.items)}
         <p style="color:#6b6864;font-size:13px">Depending on your bank or UPI app, it can take a few days to show in your account. If you don't see it, please contact us using the details below.</p>`,
      ),
      this.sendToAdmins(
        `Refund recorded: ${amount} · ${orderLabel}`,
        `<p>A refund of <b>${amount}</b> was recorded for ${escapeHtml(vo.vendor.name)}'s cancelled items in order <b>${escapeHtml(orderLabel)}</b> (${escapeHtml(order.customer.name ?? order.customer.email)}).</p>
         ${vo.refundNote ? `<p>Note: ${escapeHtml(vo.refundNote)}</p>` : ''}`,
      ),
    ]);
  }

  private async loadOrderForEmail(orderId: string) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: { select: { name: true, email: true, mobile: true } },
        address: true,
        vendorOrders: {
          include: { vendor: { select: { name: true, email: true } }, items: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  private itemsHtml(items: { productNameSnapshot: string; units: string | null; quantity: number; productLogoSnapshot: string | null }[]) {
    return orderItemsHtml(
      items.map((i) => ({
        productName:
          i.units && !i.productNameSnapshot.toLowerCase().includes(i.units.toLowerCase())
            ? `${i.productNameSnapshot} (${i.units})`
            : i.productNameSnapshot,
        quantity: i.quantity,
        productLogo: i.productLogoSnapshot,
      })),
      this.appBaseUrl(),
    );
  }

  /** Items grouped under "Sold by <seller>" headings when there is more than one seller. */
  private itemsBySellerHtml(
    vendorOrders: { vendor: { name: string }; items: Parameters<EmailService['itemsHtml']>[0] }[],
  ) {
    if (vendorOrders.length === 1) return this.itemsHtml(vendorOrders[0].items);
    return vendorOrders
      .map(
        (vo) =>
          `<p style="margin:14px 0 0;font-weight:700;color:#0a5c96">Sold by ${escapeHtml(vo.vendor.name)}</p>${this.itemsHtml(vo.items)}`,
      )
      .join('');
  }

  private appBaseUrl() {
    return this.config.get<string>('APP_BASE_URL', 'http://localhost:3000');
  }

  private orderPageUrl(orderId: string) {
    return `${this.config.get<string>('STOREFRONT_URL', 'https://mintplus.co.in')}/orders/${orderId}`;
  }

  private sellerOrdersUrl() {
    return `${this.config.get<string>('SELLER_PORTAL_URL', 'https://seller.mintplus.co.in')}/seller/orders`;
  }

  private vendorCc() {
    return this.config
      .get<string>('VENDOR_ORDER_CC', 'parthanbdl@gmail.com,mintplus.circle@gmail.com')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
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

const money = (n: number) =>
  `₹${n.toLocaleString('en-IN', Number.isInteger(n) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function paymentLabel(mode: string, status?: string) {
  if (mode === 'COD') return 'Cash on delivery';
  if (mode === 'UPI') {
    if (!status || status === 'SUCCESS') return 'Paid by UPI';
    if (status === 'FAILED') return 'UPI payment not received';
    return 'UPI (payment being confirmed)';
  }
  return mode;
}

/** A UPI order whose payment the Mint+ team hasn't confirmed yet: sellers must not ship it. */
function upiUnconfirmed(order: { paymentMode: string; paymentStatus: string }) {
  return order.paymentMode === 'UPI' && order.paymentStatus !== 'SUCCESS';
}

function addressText(a: { houseNo: string | null; addressLine: string; landmark: string | null; city: string | null; district: string | null; state: string | null; pincode: string | null } | null) {
  if (!a) return '';
  return [a.houseNo, a.addressLine, a.landmark, a.city, a.district, a.state, a.pincode].filter(Boolean).join(', ');
}

function button(href: string, label: string) {
  return `<a href="${href}" style="display:inline-block;background:#0a5c96;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">${escapeHtml(label)}</a>`;
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  PLACED: 'Placed',
  CONFIRMED: 'Accepted',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

/** Customer-facing wording for each step of a seller's part of an order. */
const STATUS_TEXT: Record<OrderStatus, { subject: (seller: string) => string; line: (seller: string) => string; pushTitle: string }> = {
  PLACED: {
    subject: (s) => `Update from ${s}`,
    line: (s) => `Your order from ${s} is placed and waiting for the seller to accept it.`,
    pushTitle: 'Order update',
  },
  CONFIRMED: {
    subject: (s) => `${s} accepted your order`,
    line: (s) => `${s} has accepted your order and is getting it ready.`,
    pushTitle: 'Order accepted',
  },
  SHIPPED: {
    subject: (s) => `On the way from ${s}`,
    line: (s) => `Your items from ${s} have been shipped and are on the way.`,
    pushTitle: 'Order on the way',
  },
  DELIVERED: {
    subject: (s) => `Delivered: your items from ${s}`,
    line: (s) => `Your items from ${s} have been delivered. We hope you enjoy them!`,
    pushTitle: 'Order delivered',
  },
  CANCELLED: {
    subject: (s) => `Items from ${s} cancelled`,
    line: (s) => `Your items from ${s} have been cancelled.`,
    pushTitle: 'Order cancelled',
  },
};
