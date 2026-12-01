/** The full MintPlus mark for large contexts (auth screens, app icon, Play Store): a tote bag
 * holding three dots, the center one enlarged to carry the "M". At header/favicon scale, use
 * Logo.tsx instead -- this much detail blurs into noise below ~64px. */
export default function LogoMark({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className="flex-shrink-0">
      <rect width="100" height="100" rx="22" fill="#0382c7" />
      <path d="M32 34 Q32 15 50 15 Q68 15 68 34" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      <path d="M24 34 H76 L70 88 H30 Z" fill="#fff" />
      <circle cx="33" cy="60" r="5" fill="#db261f" />
      <circle cx="67" cy="60" r="5" fill="#1c1b1f" />
      <circle cx="50" cy="60" r="9" fill="#0382c7" />
      <path d="M45 65 L47.5 55 L50 61" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M50 61 L52.5 55 L55 65" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
