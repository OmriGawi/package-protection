/**
 * The ink texture every verdict stamp is printed with (`.stamp` in index.css
 * points its `filter` here). Rendered once, by App.
 *
 * Two layers of noise: fine speckle knocks small holes out of the ink, the way
 * a rubber stamp never inks evenly, and a slow wobble roughens its edges. Both
 * are kept light — the word on the stamp is the verdict, and it has to stay
 * readable at table size.
 */
export function StampInk() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <filter id="stamp-ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="speckle" />
          <feColorMatrix
            in="speckle"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.9"
            result="holes"
          />
          <feComposite in="SourceGraphic" in2="holes" operator="in" result="inked" />
          <feTurbulence type="turbulence" baseFrequency="0.05" numOctaves="2" seed="2" result="wobble" />
          <feDisplacementMap in="inked" in2="wobble" scale="1.2" />
        </filter>
      </defs>
    </svg>
  );
}
