import { Link } from 'react-router-dom';
import LegalLayout from '../components/LegalLayout';

export default function PrivacyPolicyPage() {
  return (
    <LegalLayout title="Privacy Policy" updatedAt="7 December 2026">
      <section>
        <h2>1. Who we are</h2>
        <p>
          MintPlus is an online marketplace operated by Vibhav Enterprise Solutions, 7, Raghavendra Nagar Extension,
          Rajeshwari Salai, Perungalathur, Chennai – 600063, India ("MintPlus", "we", "us"). Through the MintPlus
          Android app and the website mintplus.co.in, customers buy groceries, everyday essentials and bakery items
          sold by MintPlus and by independent sellers listed on the platform (for example, Yummtumm Delights).
        </p>
        <p>
          The MintPlus Android app is published on Google Play by Sasvata Mobility on behalf of Vibhav Enterprise
          Solutions. Vibhav Enterprise Solutions decides how your personal data is used and is responsible for it
          under this policy.
        </p>
        <p>
          This policy explains what personal data we collect, why, who we share it with and the choices you have. It
          is written to meet the Digital Personal Data Protection Act, 2023, the Information Technology Act, 2000 and
          the rules made under them.
        </p>
      </section>

      <section>
        <h2>2. Information we collect</h2>
        <ul>
          <li>
            <b>Account details:</b> your name, email address, mobile number and password. Passwords are stored only in
            hashed form, never in plain text.
          </li>
          <li>
            <b>Delivery addresses</b> you save or enter at checkout.
          </li>
          <li>
            <b>Order details:</b> items ordered, prices, taxes, coupons, reward points used, payment method (Cash on
            Delivery or UPI), payment status, delivery status and invoices.
          </li>
          <li>
            <b>Content you give us:</b> product reviews and ratings, messages sent through the contact form, and
            photos or descriptions you share when reporting a problem with an order.
          </li>
          <li>
            <b>Wishlist, stock alerts, referral and reward activity</b> linked to your account.
          </li>
          <li>
            <b>Device and app information:</b> a push-notification token for your device (if you allow
            notifications), device type, operating system and app version, and basic logs used for security and
            troubleshooting.
          </li>
        </ul>
        <p>
          We do <b>not</b> collect your precise location, contacts, call logs, SMS or files on your phone. We do not
          see or store your UPI PIN or bank details: UPI payments are completed in your own UPI app (such as Google
          Pay, PhonePe or Paytm).
        </p>
      </section>

      <section>
        <h2>3. How we use your information</h2>
        <ul>
          <li>To create and secure your account, including verifying your email with a one-time password (OTP).</li>
          <li>To take, process, deliver and support your orders, and to issue invoices and credit notes.</li>
          <li>To send order updates by email and, if you allow it, by push notification.</li>
          <li>To run coupons, referrals and reward points, and to show your reviews to other customers.</li>
          <li>To answer your questions and handle cancellations, returns and refunds.</li>
          <li>To prevent fraud and misuse, keep the service working, and meet legal and tax obligations.</li>
          <li>
            To send offers and announcements, only if you have opted in to notifications. You can switch these off at
            any time.
          </li>
        </ul>
      </section>

      <section>
        <h2>4. Who we share it with</h2>
        <p>We never sell your personal data. We share it only as needed to run MintPlus:</p>
        <ul>
          <li>
            <b>Sellers</b> on MintPlus receive the details needed to fulfil your order from them (your name, delivery
            address, phone number and the items ordered).
          </li>
          <li>
            <b>Delivery partners</b> receive your name, address and phone number to deliver your order.
          </li>
          <li>
            <b>Service providers</b> that process data on our behalf: Google Firebase Cloud Messaging (push
            notifications), Zoho ZeptoMail (transactional email) and our hosting provider. They may use the data only
            to provide their service to us.
          </li>
          <li>
            <b>Authorities</b>, when required by law or to protect the rights and safety of our customers and
            business.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. How long we keep it</h2>
        <p>
          We keep your account data while your account is active. If you delete your account, your name, mobile number,
          password, saved addresses, wishlist, stock alerts, reward points and device notification tokens are
          deleted, and your email is removed from the account. Past orders and invoices, including the delivery
          address on each, are kept for as long as tax and accounting laws require (generally 8 years), but are no
          longer linked to any identifiable account.
        </p>
      </section>

      <section>
        <h2>6. Your rights and choices</h2>
        <ul>
          <li>See and correct your details from the Account section of the app or website.</li>
          <li>Turn push notifications on or off in the app, the website's Account page, or your phone's settings.</li>
          <li>
            Delete your account at any time from Account → Delete account, or by following the steps on our{' '}
            <Link to="/delete-account">account deletion page</Link>.
          </li>
          <li>
            Ask us for a copy of your data, withdraw consent, or raise a complaint by writing to the Grievance Officer
            below.
          </li>
        </ul>
      </section>

      <section>
        <h2>7. Security</h2>
        <p>
          All data is sent over encrypted HTTPS connections, passwords are hashed, and access to customer data is
          limited to staff who need it. No system is completely secure, but we work to protect your information and
          will notify you and the authorities of a data breach where the law requires it.
        </p>
      </section>

      <section>
        <h2>8. Children</h2>
        <p>
          MintPlus is meant for adults. You must be 18 or older to create an account and place orders. We do not
          knowingly collect data from children.
        </p>
      </section>

      <section>
        <h2>9. Changes to this policy</h2>
        <p>
          We may update this policy from time to time. The latest version is always on this page, with its "Last
          updated" date. If a change is significant, we will also tell you in the app or by email.
        </p>
      </section>

      <section>
        <h2>10. Contact and Grievance Officer</h2>
        <p>
          For any question, request or complaint about your personal data, contact our Grievance Officer:
          <br />
          Grievance Officer, Vibhav Enterprise Solutions
          <br />
          7, Raghavendra Nagar Extension, Rajeshwari Salai, Perungalathur, Chennai – 600063
          <br />
          Email: <a href="mailto:support@vibhaventerprise.com">support@vibhaventerprise.com</a> · Phone:{' '}
          <a href="tel:+919444907658">+91-9444907658</a> (Monday to Saturday, 10 am – 6 pm)
          <br />
          We acknowledge complaints within 48 hours and aim to resolve them within 30 days.
        </p>
      </section>
    </LegalLayout>
  );
}
