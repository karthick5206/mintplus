import { Link } from 'react-router-dom';
import LegalLayout from '../components/LegalLayout';

export default function TermsPage() {
  return (
    <LegalLayout title="Terms & Conditions" updatedAt="7 December 2026">
      <section>
        <h2>1. About these terms</h2>
        <p>
          These terms apply to your use of the MintPlus Android app and the website mintplus.co.in, operated by
          Vibhav Enterprise Solutions, 7, Raghavendra Nagar Extension, Rajeshwari Salai, Perungalathur, Chennai –
          600063 ("MintPlus", "we", "us"). By creating an account or placing an order, you agree to these terms, our{' '}
          <Link to="/privacy-policy">Privacy Policy</Link> and our <Link to="/refund-policy">Refund Policy</Link>.
        </p>
        <p>
          The MintPlus Android app is published on Google Play by Sasvata Mobility on behalf of Vibhav Enterprise
          Solutions. Your purchase agreement is with Vibhav Enterprise Solutions (or with the seller of the product).
        </p>
      </section>

      <section>
        <h2>2. MintPlus is a marketplace</h2>
        <p>
          Products on MintPlus are sold either by MintPlus itself or by independent sellers (for example, Yummtumm
          Delights for cookies and cakes). Each product page shows who the seller is. The seller is responsible for
          the product's quality, description, packaging and legal compliance (including food-safety licences for food
          items). MintPlus provides the platform, takes the order and payment on the seller's behalf, coordinates
          delivery and handles customer support.
        </p>
      </section>

      <section>
        <h2>3. Your account</h2>
        <ul>
          <li>You must be at least 18 years old and give accurate details, including a working email and mobile number.</li>
          <li>Keep your password private. You are responsible for activity under your account.</li>
          <li>You can delete your account at any time from the Account section of the app or website.</li>
        </ul>
      </section>

      <section>
        <h2>4. Products, prices and taxes</h2>
        <p>
          Prices are in Indian Rupees and include or show applicable GST, as displayed at checkout along with any
          delivery charge. Product photos are representative; handmade and baked items may vary slightly in look. If a
          price or listing is wrong, we will contact you before processing the order, and you may cancel it for a full
          refund.
        </p>
      </section>

      <section>
        <h2>5. Orders and payment</h2>
        <ul>
          <li>An order is confirmed once you receive an order confirmation in the app or by email.</li>
          <li>
            You can pay by <b>Cash on Delivery</b> or by <b>UPI</b> (Google Pay, PhonePe, Paytm or any UPI app). For
            UPI, your order is placed after you complete the payment in your UPI app and confirm it.
          </li>
          <li>We may refuse or cancel an order in cases of suspected fraud, stock unavailability or an address we cannot serve. Any amount paid will then be refunded in full.</li>
          <li>Coupons and reward points follow the conditions shown with them, have no cash value and cannot be transferred.</li>
        </ul>
      </section>

      <section>
        <h2>6. Delivery</h2>
        <p>
          We deliver to the address you choose at checkout, within our service areas. Delivery times shown are
          estimates. Please make sure someone is available to receive the order; perishable items that cannot be
          delivered because no one is available may not be eligible for a refund.
        </p>
      </section>

      <section>
        <h2>7. Cancellations, returns and refunds</h2>
        <p>
          Cancellations, returns and refunds, including the special rules for fresh, perishable and made-to-order
          bakery items, are covered in our <Link to="/refund-policy">Refund Policy</Link>.
        </p>
      </section>

      <section>
        <h2>8. Reviews and content</h2>
        <p>
          Reviews must be honest and about your own experience. Do not post anything unlawful, abusive, misleading or
          that infringes someone else's rights. We may remove content that breaks these rules. By posting a review,
          you allow MintPlus to display it on the app and website.
        </p>
      </section>

      <section>
        <h2>9. Fair use</h2>
        <p>
          Use MintPlus only for lawful, personal purposes. Do not try to access other people's accounts, disrupt the
          service, scrape data, or misuse offers. We may suspend accounts that do.
        </p>
      </section>

      <section>
        <h2>10. Intellectual property</h2>
        <p>
          The MintPlus name, logos, app and website content belong to Vibhav Enterprise Solutions or the respective
          sellers. You may not copy or reuse them without permission.
        </p>
      </section>

      <section>
        <h2>11. Liability</h2>
        <p>
          To the extent permitted by law, MintPlus is not liable for indirect or consequential losses, or for delays
          caused by events outside our reasonable control. Our total liability for any order is limited to the amount
          you paid for it. Nothing in these terms limits your rights under the Consumer Protection Act, 2019.
        </p>
      </section>

      <section>
        <h2>12. Governing law and complaints</h2>
        <p>
          These terms are governed by the laws of India, and courts in Chennai have jurisdiction. For any complaint,
          contact our Grievance Officer at{' '}
          <a href="mailto:support@vibhaventerprise.com">support@vibhaventerprise.com</a> or{' '}
          <a href="tel:+919444907658">+91-9444907658</a>. We acknowledge complaints within 48 hours and aim to
          resolve them within 30 days.
        </p>
      </section>

      <section>
        <h2>13. Changes</h2>
        <p>
          We may update these terms. The latest version is always on this page. Continuing to use MintPlus after a
          change means you accept the updated terms.
        </p>
      </section>
    </LegalLayout>
  );
}
