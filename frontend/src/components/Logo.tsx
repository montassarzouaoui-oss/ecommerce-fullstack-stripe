interface LogoProps {
  size?: number;
  /** One colour, the colour of the surrounding text: for the top bar. */
  mono?: boolean;
}

/** The shop's mark, also used as the browser tab icon. The name is written beside it. */
export default function Logo({ size = 40, mono }: LogoProps) {
  if (!mono) return <img src="/favicon.svg" alt="" width={size} height={size} />;

  // The same bag and processor as favicon.svg, drawn as fine lines.
  return (
    <svg
      width={size}
      height={size}
      viewBox="9 6 46 54"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M23.5 23v-4.5a8.5 8.5 0 0 1 17 0V23M15 23h34l-2 28a5 5 0 0 1-5 4.5H22a5 5 0 0 1-5-4.5z" />
      <rect x="25" y="32" width="14" height="14" rx="3" />
    </svg>
  );
}
