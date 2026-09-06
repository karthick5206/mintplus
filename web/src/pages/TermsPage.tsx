import LegalLayout from '../components/LegalLayout';

export default function TermsPage() {
  return (
    <LegalLayout title="Terms & Conditions" updatedAt="6 September 2026">
      <section>
        <h2>1. Acceptance of terms</h2>
        <p>
          By creating an account or placing an order on MintPlus, you agree to these Terms &amp; Conditions.
          MintPlus enables retail sales of items marketed by Vibhav Enterprise Solutions, allowing customers to
          choose items from our inventory for door delivery. If you do not agree to these terms, please do not use
          the app or website.
        </p>
      </section>

      <section>
        <h2>2. Account registration</h2>
        <p>
          You must provide accurate, current information (including a valid email address and mobile number) when
          creating an account, and verify your email via the OTP sent to you. You are responsible for keeping your
          password confidential and for all activity under your account.
        </p>
      </section>

      <section>
        <h2>3. Products and pricing</h2>
        <p>
          Product listings, prices, and applicable taxes (CGST/SGST/IGST) are shown at the time of ordering. We make
          reasonable efforts to keep pricing and availability accurate, but errors may occur; if a listed price is
          incorrect, we will contact you before processing the order.
        </p>
      </section>

      <section>
        <h2>4. Orders and payment</h2>
        <ul>
          <li>Orders are placed by selecting items and a delivery address, then confirming at checkout.</li>
          <li>Currently, orders are fulfilled Cash on Delivery (COD); the amount shown at checkout, including GST and delivery charges, is payable on delivery.</li>
          <li>An order confirmation and tax invoice are sent to your registered email once an order is placed.</li>
        </ul>
      </section>

      <section>
        <h2>5. Delivery</h2>
        <p>
          We deliver to the address you provide at checkout. Delivery timelines are estimates and may vary due to
          product availability, location, or circumstances beyond our control.
        </p>
      </section>

      <section>
        <h2>6. Cancellations</h2>
        <p>
          You may cancel an order before it is shipped, from the Orders section of the app. Once an order is
          cancelled, you will receive a cancellation email with the updated (cancelled) invoice. See our{' '}
          <a href="/refund-policy" className="text-brand-500 hover:underline">
            Refund Policy
          </a>{' '}
          for details on refunds.
        </p>
      </section>

      <section>
        <h2>7. User conduct</h2>
        <p>
          You agree to use MintPlus only for lawful purposes, and not to misuse the platform (including attempting
          to access other customers' accounts or interfere with the normal operation of the service).
        </p>
      </section>

      <section>
        <h2>8. Limitation of liability</h2>
        <p>
          MintPlus and Vibhav Enterprise Solutions are not liable for indirect or consequential losses arising from
          use of the app, delays in delivery, or product unavailability, to the extent permitted by applicable law.
        </p>
      </section>

      <section>
        <h2>9. Changes to these terms</h2>
        <p>
          We may update these Terms &amp; Conditions from time to time. Continued use of MintPlus after changes are
          posted constitutes acceptance of the revised terms.
        </p>
      </section>

      <section>
        <h2>10. Contact us</h2>
        <p>Questions about these terms can be directed to us through the Help &amp; Support section of the app.</p>
      </section>
    </LegalLayout>
  );
}
