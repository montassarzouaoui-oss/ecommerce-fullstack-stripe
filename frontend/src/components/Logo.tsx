import { useId } from 'react';

/**
 * The shop's mark: a shopping cart whose basket is a computer screen. Drawn for this
 * project; the same drawing, on a dark tile, is the browser tab icon (favicon.svg).
 */
export default function Logo({ size = 40 }: { size?: number }) {
  // Several logos can be on one page: their gradients need distinct ids.
  const id = useId();
  const warm = `${id}-warm`;
  const screen = `${id}-screen`;

  return (
    <svg
      width={(size * 72) / 60}
      height={size}
      viewBox="0 0 72 60"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={warm} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd75e" />
          <stop offset="1" stopColor="#ff7a1a" />
        </linearGradient>
        <linearGradient id={screen} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f6fd1" />
          <stop offset="1" stopColor="#0c2a55" />
        </linearGradient>
      </defs>
      {/* Handle, frame under the basket and wheels */}
      <path
        d="M3 7h5.500a4 4 0 0 1 3.900 3.100L20 46h43"
        fill="none"
        stroke={`url(#${warm})`}
        strokeWidth="4.500"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="28" cy="54" r="5" fill={`url(#${warm})`} />
      <circle cx="56" cy="54" r="5" fill={`url(#${warm})`} />
      {/* The screen carried as the basket */}
      <rect x="16" y="3" width="54" height="37" rx="8" fill={`url(#${warm})`} />
      <rect x="21" y="8" width="44" height="27" rx="4" fill={`url(#${screen})`} />
      <path d="M47 10.500 35.500 23h7L39 33l12.500-13.500h-7z" fill="#fff" />
    </svg>
  );
}
