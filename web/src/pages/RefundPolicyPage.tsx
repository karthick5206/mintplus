import LegalLayout from '../components/LegalLayout';

export default function RefundPolicyPage() {
  return (
    <LegalLayout title="Refund Policy" updatedAt="6 September 2026">
      <section>
        <h2>1. Order cancellations</h2>
        <p>
          You can cancel an order from the Orders section of the app as long as it has not yet been shipped. Once
          cancelled, you'll receive an email confirming the cancellation, along with a cancelled invoice showing the
          refund amount, if any.
        </p>
      </section>

      <section>
        <h2>2. Cash on Delivery (COD) orders</h2>
        <p>
          For COD orders, no payment is collected until delivery. If a COD order is cancelled before delivery, no
          amount is charged and no refund is applicable, since no payment was collected.
        </p>
      </section>

      <section>
        <h2>3. Paid orders</h2>
        <p>
          If an order was paid for online and is subsequently cancelled or cannot be fulfilled, the full order amount
          is eligible for a refund to the original payment method. Refunds are typically processed within 5-7
          business days, depending on your bank or payment provider.
        </p>
      </section>

      <section>
        <h2>4. Damaged, incorrect, or missing items</h2>
        <p>
          If you receive a damaged, incorrect, or incomplete order, please contact us through the Help &amp; Support
          section within 48 hours of delivery, along with a description (and photo, if possible) of the issue. We
          will review the request and arrange a replacement or refund as appropriate.
        </p>
      </section>

      <section>
        <h2>5. Non-returnable items</h2>
        <p>
          Because MintPlus deals in fresh and perishable groceries, items already delivered in good condition
          generally cannot be returned. Refunds for delivered items are considered on a case-by-case basis for
          quality issues reported promptly.
        </p>
      </section>

      <section>
        <h2>6. How to request a refund</h2>
        <ul>
          <li>Open the relevant order from the Orders section of the app.</li>
          <li>Use the cancel option (if the order hasn't shipped yet), or contact Help &amp; Support for delivered-order issues.</li>
          <li>You'll receive an email confirming the outcome, including the refund amount where applicable.</li>
        </ul>
      </section>

      <section>
        <h2>7. Contact us</h2>
        <p>For any questions about this Refund Policy, please reach us through the Help &amp; Support section of the app.</p>
      </section>
    </LegalLayout>
  );
}
