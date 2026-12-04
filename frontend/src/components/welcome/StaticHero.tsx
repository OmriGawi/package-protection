/**
 * The entry page's still picture: the 3D carton's resting frame, drawn once in
 * SVG — kraft, the blue tamper tape over the seam, the shipping label, and the
 * "תקינה" stamp the hero lands on load. It stands in whenever the scene should
 * not or cannot run (reduced motion, no WebGL, the scene threw, or its code has
 * not arrived yet), so it has to hold up on its own rather than read as a
 * placeholder.
 *
 * Every color and both typefaces are tokens, so it follows the theme like the
 * rest of the page.
 */

/** Isometric axes for the two visible side faces: one unit along a face's
 *  width moves 0.458 units down (left face) or up (right face). */
const LEFT_FACE = "matrix(1 0.458 0 1";
const RIGHT_FACE = "matrix(1 -0.458 0 1";

export function StaticHero() {
  return (
    <svg className="welcome-still" viewBox="0 0 420 360" role="img" aria-label="איור: קרטון חתום בסרט ביטחון, עם תווית משלוח וחותמת תקינה">
      <defs>
        <radialGradient id="welcome-still-shadow" cx="50%" cy="50%" r="50%">
          {/* A shadow is the absence of light in either theme. */}
          <stop offset="0%" stopColor="#000" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="214" cy="306" rx="168" ry="34" fill="url(#welcome-still-shadow)" />

      {/* The carton: top in full light, the right face a step down, the left
          face in shade. */}
      <g stroke="var(--kraft-deep)" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M210 70 L330 125 L210 180 L90 125 Z" fill="var(--kraft)" />
        <path d="M90 125 L210 180 L210 300 L90 245 Z" fill="var(--kraft-deep)" />
        <path d="M210 180 L330 125 L330 245 L210 300 Z" fill="var(--kraft-shade)" />
      </g>

      {/* Tamper tape along the seam, and folded down over the right face. */}
      <path d="M162 92 L282 147 L258 158 L138 103 Z" fill="var(--tape)" />
      <path d="M258 158 L282 147 L282 199 L258 210 Z" fill="var(--tape)" />
      <path d="M150 97.5 L270 152.5" stroke="var(--label-paper)" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="2 6" />

      {/* The shipping label, on the left face. */}
      <g transform={`${LEFT_FACE} 108 162)`}>
        <rect width="68" height="44" rx="2" fill="var(--label-paper)" />
        <text
          x="62"
          y="12"
          direction="rtl"
          textAnchor="start"
          fontSize="9"
          fontWeight="600"
          fill="var(--label-ink)"
          style={{ fontFamily: "var(--font-text)" }}
        >
          משלוח 1042
        </text>
        <g fill="var(--label-ink)">
          {[6, 9, 14, 16, 21, 26, 28, 33, 38, 40, 45, 50, 53, 58].map((x, index) => (
            <rect key={x} x={x} y="20" width={index % 3 === 0 ? 2.4 : 1.2} height="18" />
          ))}
        </g>
      </g>

      {/* The verdict stamp, on the right face. */}
      <g transform={`${RIGHT_FACE} 226 246)`}>
        <g transform="rotate(-7 38 -4)" fill="none" stroke="var(--ink-green)">
          <rect x="2" y="-24" width="76" height="40" rx="5" strokeWidth="2.6" />
          <rect x="6.5" y="-19.5" width="67" height="31" rx="3" strokeWidth="1" />
          <text
            x="40"
            y="4"
            direction="rtl"
            textAnchor="middle"
            fontSize="19"
            fontWeight="900"
            fill="var(--ink-green)"
            stroke="none"
            style={{ fontFamily: "var(--font-display)" }}
          >
            תקינה
          </text>
        </g>
      </g>
    </svg>
  );
}
