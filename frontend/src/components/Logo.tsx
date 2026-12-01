/** The shop's mark, also used as the browser tab icon. The name is written beside it. */
export default function Logo({ size = 40 }: { size?: number }) {
  return <img src="/favicon.svg" alt="" width={size} height={size} />;
}
