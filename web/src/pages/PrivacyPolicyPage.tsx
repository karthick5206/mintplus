import LegalLayout from '../components/LegalLayout';

export default function PrivacyPolicyPage() {
  return (
    <LegalLayout title="Privacy Policy" updatedAt="6 September 2026">
      <section>
        <h2>1. Introduction</h2>
        <p>
          MintPlus ("we", "us", "our") enables retail sales of items marketed by Vibhav Enterprise Solutions. This
          Privacy Policy explains what information we collect through the MintPlus app and website, how we use it,
          and the choices you have.
        </p>
      </section>

      <section>
        <h2>2. Information we collect</h2>
        <p>We collect information you provide directly, and information generated when you use MintPlus:</p>
        <ul>
          <li>Account details: name, email address, mobile number, and password (stored securely, never in plain text).</li>
          <li>Order details: delivery addresses, items purchased, order value, and payment method (COD or online).</li>
          <li>Usage information: pages viewed, searches, and basic device/browser information for security and troubleshooting.</li>
        </ul>
      </section>

      <section>
        <h2>3. How we use your information</h2>
        <ul>
          <li>To create and manage your account, and to verify your identity via email OTP.</li>
          <li>To process, deliver, and communicate about your orders (confirmations, status updates, invoices, cancellations).</li>
          <li>To respond to support requests and improve our products and services.</li>
          <li>To send account-related and transactional emails. We do not send marketing email without your consent.</li>
        </ul>
      </section>

      <section>
        <h2>4. Sharing of information</h2>
        <p>
          We do not sell your personal information. We share information only with service providers who help us
          operate MintPlus (for example, email delivery for order notifications), and only to the extent needed to
          provide the service. We may disclose information if required by law.
        </p>
      </section>

      <section>
        <h2>5. Data retention</h2>
        <p>
          We retain account and order information for as long as your account is active and as needed to comply with
          legal, accounting, and reporting obligations. If you delete your account, your profile, saved addresses,
          and wishlist are permanently removed; order records are retained (with your personal details anonymized)
          for accounting purposes.
        </p>
      </section>

      <section>
        <h2>6. Your choices</h2>
        <ul>
          <li>You can review and update your profile information from the Account page at any time.</li>
          <li>You can delete your account at any time from the Account page.</li>
          <li>You can contact us to ask questions about the personal information we hold about you.</li>
        </ul>
      </section>

      <section>
        <h2>7. Security</h2>
        <p>
          We use reasonable technical and organizational measures to protect your information, including password
          hashing and encrypted transmission. No method of transmission or storage is 100% secure, and we cannot
          guarantee absolute security.
        </p>
      </section>

      <section>
        <h2>8. Changes to this policy</h2>
        <p>
          We may update this Privacy Policy from time to time. We will post the updated version on this page with a
          revised "Last updated" date.
        </p>
      </section>

      <section>
        <h2>9. Contact us</h2>
        <p>If you have questions about this Privacy Policy, please contact us through the Help &amp; Support section of the app.</p>
      </section>
    </LegalLayout>
  );
}
