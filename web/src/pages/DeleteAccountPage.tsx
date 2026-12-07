import { Link } from 'react-router-dom';
import LegalLayout from '../components/LegalLayout';

/** Public page Google Play requires: how to delete a MintPlus account and what happens to the data. */
export default function DeleteAccountPage() {
  return (
    <LegalLayout title="Delete your MintPlus account" updatedAt="7 December 2026">
      <section>
        <h2>Delete it in the app</h2>
        <ul>
          <li>Open the MintPlus app and sign in.</li>
          <li>Go to <b>Account</b> and tap <b>Delete account</b>.</li>
          <li>Confirm. Your account is deleted straight away.</li>
        </ul>
      </section>

      <section>
        <h2>Delete it on the website</h2>
        <ul>
          <li>
            <Link to="/signin">Sign in</Link> at mintplus.co.in.
          </li>
          <li>Open your <Link to="/account">Account</Link> page and choose <b>Delete account</b>, then confirm.</li>
        </ul>
      </section>

      <section>
        <h2>Can't sign in?</h2>
        <p>
          Email <a href="mailto:support@vibhaventerprise.com?subject=Delete%20my%20MintPlus%20account">support@vibhaventerprise.com</a>{' '}
          from the email address on your account, with the subject "Delete my MintPlus account". We will confirm your
          identity and delete the account within 7 days.
        </p>
      </section>

      <section>
        <h2>What gets deleted</h2>
        <ul>
          <li>
            Deleted straight away: your name, email, mobile number, GSTIN, profile photo, password, saved addresses,
            wishlist, stock alerts, reward points, sign-in sessions and device notification tokens.
          </li>
          <li>
            Kept: past orders and their invoices, including the delivery address used for each order, because tax and
            accounting laws require us to keep them (generally for 8 years). Reviews you posted stay on products but
            no longer show your name.
          </li>
        </ul>
        <p>
          See our <Link to="/privacy-policy">Privacy Policy</Link> for more on how we handle your data.
        </p>
      </section>
    </LegalLayout>
  );
}
