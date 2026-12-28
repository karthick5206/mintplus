/** The Mint+ mark (original artwork, 2026-12): two broken rings around a white disc carrying a
 * red "C" and plus, on the logo-blue tile. Same 64-unit geometry as the Android launcher icon
 * (mobile/composeApp/src/androidMain/res/drawable/ic_launcher_foreground.xml) and favicon.svg. */
export default function Logo({ size = 32, title }: { size?: number; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className="flex-shrink-0"
    >
      <rect width="64" height="64" rx="15" fill="#0a5c96" />
      <path
        d="M52.07,46.05 A24.5,24.5 0 0 1 7.58,29.99 M11.96,17.91 A24.5,24.5 0 0 1 56.41,34.05"
        fill="none"
        stroke="#7cc4f0"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M15.09,25.84 A18,18 0 1 1 17.15,42.17" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="32" r="12.5" fill="#fff" />
      <path d="M37.4,27.6 A7,7 0 1,0 37.4,36.4" fill="none" stroke="#d7261e" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M38.6,29h2.4v6h-2.4z M36.8,30.8h6v2.4h-6z" fill="#d7261e" />
    </svg>
  );
}

/** Mark + "Mint+" wordmark, for the header and footer. */
export function Wordmark({ size = 34, light = false }: { size?: number; light?: boolean }) {
  return (
    <span className="flex flex-shrink-0 items-center gap-2">
      <Logo size={size} />
      <span
        className={`font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}
        style={{ fontSize: Math.round(size * 0.66) }}
      >
        Mint<span className={light ? 'text-logo-ring' : 'text-offer-500'}>+</span>
      </span>
    </span>
  );
}
