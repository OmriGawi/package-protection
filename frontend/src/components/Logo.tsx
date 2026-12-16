/** The shield + box mark (logo option 3C, DESIGN.md §11 2026-09-04).
 *
 *  Its colors are the mark's own and stay literal: a logo keeps its identity
 *  in either theme, and the rail it sits on is dark in both. */
export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 1.09)}
      viewBox="0 0 110 120"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M55 6 L98 22 V60 C98 88 80 106 55 116 C30 106 12 88 12 60 V22 Z"
        stroke="#2b7fae"
        strokeWidth={7}
        strokeLinejoin="round"
        fill="#eaf6fc"
      />
      <rect x="35" y="48" width="40" height="34" rx="3" stroke="#12384c" strokeWidth={6} fill="none" />
      <line x1="35" y1="61" x2="75" y2="61" stroke="#12384c" strokeWidth={6} />
      <line x1="55" y1="61" x2="55" y2="82" stroke="#12384c" strokeWidth={6} />
    </svg>
  );
}
