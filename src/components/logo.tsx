/**
 * A bullnose verandah: the curved roof of an old Australian verandah, over a play button. Decorative: the product
 * name always sits next to it.
 */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#a63d1c" />
      <path d="M6 9.5h10.5c5.5 0 9.5 3.6 9.5 9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M6 9.5V25M24.6 19v6M4.5 25.5h23" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M12.5 14.5v7l6-3.5z" fill="#fff" />
    </svg>
  )
}
