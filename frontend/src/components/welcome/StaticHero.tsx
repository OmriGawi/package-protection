/**
 * The entry page's still picture: what the 3D scene shows, drawn once in SVG.
 * It stands in whenever the scene should not or cannot run — the visitor asked
 * for reduced motion, the browser has no WebGL, the scene threw, or its code
 * has not arrived yet — so it has to be worth looking at on its own rather than
 * read as a placeholder.
 *
 * Every color is a token, so it follows the theme like the rest of the app.
 */
export function StaticHero() {
  return (
    <svg
      className="welcome-still"
      viewBox="0 0 420 380"
      role="img"
      aria-label="איור: חבילה עם ארבע תמונות מצורפות וקו סריקה"
    >
      <defs>
        <radialGradient id="welcome-still-floor" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--text)" stopOpacity="0.16" />
          <stop offset="100%" stopColor="var(--text)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="welcome-still-scan" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--blue)" stopOpacity="0" />
          <stop offset="100%" stopColor="var(--blue)" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      <ellipse cx="210" cy="318" rx="150" ry="26" fill="url(#welcome-still-floor)" />
      {/* The verdict ring, in the "intact" hue: the still frame is the happy path. */}
      <ellipse cx="210" cy="304" rx="132" ry="30" fill="none" stroke="var(--green)" strokeWidth="2.5" opacity="0.7" />

      {/* Isometric box: top, left face, right face. */}
      <g stroke="var(--brand)" strokeWidth="5" strokeLinejoin="round">
        <path d="M210 70 L330 125 L210 180 L90 125 Z" fill="var(--surface)" />
        <path d="M90 125 L210 180 L210 300 L90 245 Z" fill="var(--surface-sunken)" />
        <path d="M210 180 L330 125 L330 245 L210 300 Z" fill="var(--surface)" />
        {/* The logo mark's cross, on the face toward the reader. */}
        <path d="M90 158 L210 213 M150 186 L150 272" fill="none" />
      </g>
      {/* Tape along the top seam. */}
      <path d="M150 97.5 L270 152.5" stroke="var(--blue)" strokeWidth="14" strokeLinecap="round" opacity="0.55" />

      {/* Scan sweep resting partway down the box. */}
      <path d="M78 196 L210 256 L342 196 L342 168 L210 228 L78 168 Z" fill="url(#welcome-still-scan)" />
      <path d="M78 196 L210 256 L342 196" fill="none" stroke="var(--blue)" strokeWidth="2.5" />

      {/* Photo cards: one landed on a face, three still on their way in. */}
      <g>
        <PhotoCard x={244} y={200} rotate={-24} />
        <PhotoCard x={34} y={236} rotate={-12} />
        <PhotoCard x={36} y={58} rotate={-8} />
        <PhotoCard x={318} y={34} rotate={9} />
      </g>
    </svg>
  );
}

function PhotoCard({ x, y, rotate }: { x: number; y: number; rotate: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect width="64" height="64" rx="6" fill="var(--surface)" stroke="var(--border-field)" />
      <rect x="6" y="6" width="52" height="52" rx="3" fill="var(--blue-soft)" />
      <path d="M20 40 L32 34 L44 40 L32 46 Z M20 40 V30 L32 24 L44 30 V40" fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M10 18 V10 H18 M46 10 H54 V18 M54 46 V54 H46 M18 54 H10 V46" fill="none" stroke="var(--blue)" strokeWidth="2" />
    </g>
  );
}
