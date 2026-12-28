/**
 * Formats a rupee amount the way Indian shoppers read it: "₹1,714", "₹1,23,456.50".
 * Paise appear only when there are any, so "₹195" never shows as "₹195.00" and floating-point
 * noise like 194.99550000000002 never reaches the page. Mirrors the app's Money.kt.
 */
export function formatRupees(amount: number): string {
  const totalPaise = Math.round(Math.abs(amount) * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;
  const sign = amount < 0 && totalPaise !== 0 ? '−' : '';
  const grouped = rupees.toLocaleString('en-IN');
  return paise === 0 ? `${sign}₹${grouped}` : `${sign}₹${grouped}.${String(paise).padStart(2, '0')}`;
}
