import QRCode from 'qrcode';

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
  orderId: string;
}): Promise<UpiPaymentDetails> {
  const note = `MintPlus order ${params.orderId.slice(0, 8).toUpperCase()}`;
  const query = new URLSearchParams({
    pa: params.vpa,
    pn: params.payeeName,
    am: params.amount.toFixed(2),
    cu: 'INR',
    tn: note,
  });
  const link = `upi://pay?${query.toString()}`;
  const qrCodeDataUrl = await QRCode.toDataURL(link, { margin: 1, width: 320 });

  return { link, qrCodeDataUrl, vpa: params.vpa, payeeName: params.payeeName };
}
