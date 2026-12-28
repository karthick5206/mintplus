import QRCode from 'qrcode';
import { createHash } from 'node:crypto';

/** The reference in a UPI payment's note. The QR is shown before the order exists, so it can't
 * carry the order number; instead it is worked out from the customer, the cart, the amount and
 * the day (India time), and the order stores the same reference when it is created. The admin
 * then finds "MintPlus MP…" in the Paytm/bank statement and sees it on the order. */
export function upiPaymentRef(customerId: string, items: { productId: string; quantity: number }[], amount: number, at = new Date()) {
  const day = new Date(at.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const cart = [...items]
    .sort((a, b) => a.productId.localeCompare(b.productId))
    .map((i) => `${i.productId}x${i.quantity}`)
    .join(',');
  const hash = createHash('sha256').update(`${customerId}|${cart}|${amount.toFixed(2)}|${day}`).digest('hex');
  return `MP${hash.slice(0, 8).toUpperCase()}`;
}

export interface UpiPaymentDetails {
  /** Raw upi://pay deep link -- Android/iOS can open this directly via an intent/URL scheme to
   * launch the customer's UPI app (GPay, PhonePe, Paytm, ...) chooser, pre-filled with the
   * amount. */
  link: string;
  /** The same link encoded as a scannable QR, for a desktop/web customer to scan with their
   * phone. Returned as a data: URL so it can be dropped straight into an <img src>. */
  qrCodeDataUrl: string;
  vpa: string;
  payeeName: string;
}

/**
 * Builds a static UPI payment request -- no payment gateway involved. There is deliberately no
 * callback/webhook here: UPI deep links don't report success back to the merchant, so payment
 * confirmation for a UPI order is done manually (admin marks it PAID in the CRM after checking
 * the linked UPI account's transaction history), the same way COD is confirmed on delivery.
 */
export async function buildUpiPaymentDetails(params: {
  vpa: string;
  payeeName: string;
  amount: number;
  /** Short reference for the payment note, e.g. MP1A2B3C4D (see upiPaymentRef). */
  reference: string;
}): Promise<UpiPaymentDetails> {
  // Plain letters and a space only: some UPI apps show "+" or "%2B" literally in the note.
  const note = `MintPlus ${params.reference}`;
  const query = Object.entries({
    pa: params.vpa,
    pn: params.payeeName,
    am: params.amount.toFixed(2),
    cu: 'INR',
    tn: note,
  })
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
  const link = `upi://pay?${query}`;
  const qrCodeDataUrl = await QRCode.toDataURL(link, { margin: 1, width: 320 });

  return { link, qrCodeDataUrl, vpa: params.vpa, payeeName: params.payeeName };
}
