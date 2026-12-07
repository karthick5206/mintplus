import { Link } from 'react-router-dom';
import LegalLayout from '../components/LegalLayout';

export default function RefundPolicyPage() {
  return (
    <LegalLayout title="Cancellation & Refund Policy" updatedAt="7 December 2026">
      <section>
        <h2>1. Cancelling an order</h2>
        <ul>
          <li>
            <b>Groceries and packaged items:</b> cancel any time before the order is shipped, from Orders in the app or
            website.
          </li>
          <li>
            <b>Bakery items</b> (cookies, cup cakes, tea cakes and other baked goods): cancel within <b>2 hours</b> of
            placing the order, or before it is marked as being prepared, whichever is earlier. After that, the item is
            being baked for you and cannot be cancelled.
          </li>
          <li>
            <b>Custom and celebration orders</b> (for example a cake made for a specific date or message): can be
            changed or cancelled up to <b>24 hours</b> before the agreed delivery date.
          </li>
        </ul>
        <p>You will get an email confirming the cancellation, with a cancelled invoice showing any refund due.</p>
      </section>

      <section>
        <h2>2. Damaged, wrong or missing items</h2>
        <p>
          Check your order when it arrives. If something is damaged, spoiled, wrong or missing, tell us within{' '}
          <b>24 hours of delivery for fresh and bakery items</b>, or <b>48 hours for other items</b>, with a photo of
          the item and packaging. Contact us from the order in the app, through the{' '}
          <Link to="/contact-us">Contact us</Link> page, or at{' '}
          <a href="mailto:support@vibhaventerprise.com">support@vibhaventerprise.com</a>.
        </p>
        <p>After checking, we will send a replacement or give a refund for the affected items.</p>
      </section>

      <section>
        <h2>3. Items that cannot be returned</h2>
        <p>
          Fresh, perishable and food items, including all bakery items, cannot be returned once delivered in good
          condition, for hygiene and food-safety reasons. A change of mind is not a reason for a refund on these
          items. Quality issues reported within the time above are always reviewed.
        </p>
      </section>

      <section>
        <h2>4. How refunds are paid</h2>
        <ul>
          <li>
            <b>Cash on Delivery:</b> nothing is charged until delivery, so cancelling before delivery costs nothing. For
            a refund after delivery, we pay the amount to your UPI ID or bank account.
          </li>
          <li>
            <b>UPI:</b> refunds go back to the UPI account you paid from.
          </li>
          <li>
            Approved refunds are processed within <b>2 business days</b>. Your bank or UPI app may take another 5–7
            business days to show the money.
          </li>
          <li>Each refund is recorded with a GST credit note sent to your registered email.</li>
          <li>Reward points or coupons used on the order are restored to your account where possible.</li>
        </ul>
      </section>

      <section>
        <h2>5. Orders we cannot deliver</h2>
        <p>
          If we or a seller cancel your order (for example because an item is out of stock), you get a full refund of
          any amount paid, including delivery charges.
        </p>
      </section>

      <section>
        <h2>6. Questions and complaints</h2>
        <p>
          Contact our Grievance Officer at{' '}
          <a href="mailto:support@vibhaventerprise.com">support@vibhaventerprise.com</a> or{' '}
          <a href="tel:+919444907658">+91-9444907658</a> (Monday to Saturday, 10 am – 6 pm). We acknowledge
          complaints within 48 hours.
        </p>
      </section>
    </LegalLayout>
  );
}
