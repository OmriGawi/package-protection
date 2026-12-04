/**
 * The app's motion language, in one place — design direction A, "Seal"
 * (חותמת): an evidence desk where a verdict is stamped, not faded in.
 *
 * One strong gesture at the moment that matters — the verdict landing — and
 * calm, quick motion everywhere else. Everything runs on the browser's own Web
 * Animations API (`element.animate`), with no animation library: an animation
 * never writes an inline style, so when it ends the element is styled exactly
 * as the stylesheet says, in either theme.
 *
 * Content is in the DOM, focusable and clickable from the first frame. Nothing
 * here animates `pointer-events`, `visibility` or `display`, and the only
 * thing that waits on an animation is the page exit — 220ms, during which the
 * page being left still answers every click.
 *
 * `index.css` carries the CSS half (button press, hover, the skeleton) as
 * `--motion-*` and `--ease-*` tokens; `motion.test.ts` holds those to the
 * values below.
 */

/** Milliseconds, because that is what `element.animate` takes. */
export const DURATION = {
  /** A button pressing down. */
  press: 120,
  /** Hover tints and color changes (CSS only). */
  hover: 200,
  /** The verdict stamp, from lift-off to rest. */
  stamp: 260,
  /** The row taking the stamp's blow. */
  thud: 180,
  /** A rule drawn through a stamp a manager has overridden. */
  strike: 260,
  /** A table row filing in. */
  fileIn: 420,
  /** A photo being pinned to the board. */
  pin: 320,
  /** A page arriving… */
  pageIn: 360,
  /** …and the one it replaces leaving. */
  pageOut: 220,
  /** A dialog rising. */
  dialog: 320,
  /** A toast slipping out like a receipt. */
  toast: 300,
} as const;

/** When the row thuds, from the start of the stamp: just after contact. */
export const THUD_DELAY = 190;

/** Successive rows start this far apart… */
export const FILE_IN_STAGGER = 35;
/** …but the last row of a long page starts no later than this, so a full page
 *  is a quick cascade rather than a slow ripple. */
export const FILE_IN_MAX_SPREAD = 300;

/** How far things travel, in px. */
export const DISTANCE = {
  fileIn: 16,
  pin: 12,
  page: 24,
  /** Leaving moves less than arriving: it should read as stepping aside. */
  pageOut: 8,
  dialog: 24,
  thud: 2,
  press: 3,
} as const;

/** CSS easing strings, usable both here and in `index.css`. */
export const EASE = {
  /** Most arrivals: quick, then a long settle. */
  outQuart: "cubic-bezier(0.25, 1, 0.5, 1)",
  /** Softer still at the end. */
  outExpo: "cubic-bezier(0.16, 1, 0.3, 1)",
  /** Accelerates into the paper — the stamp coming down. */
  impact: "cubic-bezier(0.55, 0, 0.9, 0.45)",
  /** Leaving. */
  in: "cubic-bezier(0.4, 0, 1, 1)",
} as const;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Whether to animate at all. Read on every call rather than once, so turning
 * reduced motion on in the OS takes effect on the next thing that moves.
 *
 * No `matchMedia` or no `element.animate` — jsdom, an old embedded webview —
 * counts as "don't": the final state is always correct on its own, so the
 * safe default is to show it.
 */
export function motionAllowed(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  if (typeof Element === "undefined" || typeof Element.prototype.animate !== "function") return false;
  return !window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * +1 when the element lays out left-to-right, -1 when right-to-left.
 *
 * Multiply a horizontal offset by this and the motion mirrors with the text:
 * "comes in from the inline end" is from the right in English and from the
 * left in this Hebrew app.
 */
export function inlineSign(element: Element): 1 | -1 {
  return getComputedStyle(element).direction === "rtl" ? -1 : 1;
}

/** `element.animate`, or nothing at all when motion is off. */
function play(element: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions): Animation | null {
  if (!motionAllowed()) return null;
  return element.animate(keyframes, options);
}

/** Start times for `count` rows filing in: FILE_IN_STAGGER apart, squeezed
 *  closer when that would spread the cascade past FILE_IN_MAX_SPREAD. */
export function fileInDelays(count: number): number[] {
  const step = count > 1 ? Math.min(FILE_IN_STAGGER, FILE_IN_MAX_SPREAD / (count - 1)) : 0;
  return Array.from({ length: count }, (_, index) => Math.round(index * step));
}

/** Table rows rise into place on a screen's first load — "filed in". */
export function fileIn(rows: Element[]): Animation[] {
  const delays = fileInDelays(rows.length);
  return rows.flatMap(
    (row, index) =>
      play(row, [{ opacity: 0, transform: `translateY(${DISTANCE.fileIn}px)` }, { opacity: 1, transform: "none" }], {
        duration: DURATION.fileIn,
        delay: delays[index],
        easing: EASE.outQuart,
        // Hidden until its turn, then nothing retained once it lands.
        fill: "backwards",
      }) ?? []
  );
}

/**
 * The verdict lands as an ink stamp: it comes down large and faint, hits the
 * paper squashed 4% flat, and settles at a slight angle — then the row it hit
 * dips 2px. The rotation is symmetric about nothing directional, so it reads
 * the same in RTL and LTR.
 */
export function stampIn(stamp: Element, row: Element | null, delay = 0): Animation[] {
  const landed = play(
    stamp,
    [
      { opacity: 0, transform: "scale(1.6) rotate(-11deg)", easing: EASE.impact },
      { opacity: 1, transform: "scale(0.96) rotate(-4deg)", offset: 0.72, easing: EASE.outQuart },
      { opacity: 1, transform: "scale(1) rotate(-4deg)" },
    ],
    { duration: DURATION.stamp, delay, fill: "backwards" }
  );
  if (!landed) return [];
  const thud = row
    ? play(
        row,
        [
          { transform: "translateY(0)" },
          { transform: `translateY(${DISTANCE.thud}px)`, offset: 0.35 },
          { transform: "translateY(0)" },
        ],
        { duration: DURATION.thud, delay: delay + THUD_DELAY, easing: "ease-out" }
      )
    : null;
  return thud ? [landed, thud] : [landed];
}

/** A rule drawn through a stamp a manager has overridden, from the inline
 *  start — where reading starts. The stamp itself stays: it is the record. */
export function strikeThrough(rule: Element): Animation | null {
  return play(rule, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
    duration: DURATION.strike,
    easing: EASE.outQuart,
    fill: "backwards",
  });
}

/** A new photo is pinned to the board: it drops into place a little large and
 *  settles as its shadow tightens. */
export function pinIn(thumb: Element): Animation | null {
  const style = getComputedStyle(document.documentElement);
  const lifted = style.getPropertyValue("--shadow-raised").trim() || "none";
  const resting = style.getPropertyValue("--shadow-card").trim() || "none";
  return play(
    thumb,
    [
      { opacity: 0, transform: `translateY(-${DISTANCE.pin}px) scale(1.04)`, boxShadow: lifted },
      { opacity: 1, transform: "none", boxShadow: resting },
    ],
    { duration: DURATION.pin, easing: EASE.outQuart, fill: "backwards" }
  );
}

/** The page arriving, from the inline end — from the left in this RTL app. */
export function pageIn(page: Element): Animation | null {
  const x = inlineSign(page) * DISTANCE.page;
  return play(page, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: "none" }], {
    duration: DURATION.pageIn,
    easing: EASE.outQuart,
    fill: "backwards",
  });
}

/** The page being left steps aside toward the inline start. Held at its end
 *  state (`forwards`) until the next page replaces it and cancels this. */
export function pageOut(page: Element): Animation | null {
  const x = -inlineSign(page) * DISTANCE.pageOut;
  return play(page, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${x}px)` }], {
    duration: DURATION.pageOut,
    easing: EASE.in,
    fill: "forwards",
  });
}

/** A dialog rises into place over a fading scrim. */
export function dialogIn(backdrop: Element, panel: Element): Animation[] {
  const scrim = play(backdrop, [{ opacity: 0 }, { opacity: 1 }], {
    duration: DURATION.pageOut,
    easing: EASE.outQuart,
    fill: "backwards",
  });
  const rise = play(
    panel,
    [{ opacity: 0, transform: `translateY(${DISTANCE.dialog}px)` }, { opacity: 1, transform: "none" }],
    { duration: DURATION.dialog, easing: EASE.outQuart, fill: "backwards" }
  );
  return [scrim, rise].filter((animation): animation is Animation => animation !== null);
}

/** A toast slips out from the top edge it is pinned to, like a receipt
 *  printing — revealed top to bottom rather than moved. */
export function receiptOut(toast: Element): Animation | null {
  return play(toast, [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], {
    duration: DURATION.toast,
    easing: EASE.outQuart,
    fill: "backwards",
  });
}

/** …and is torn back off, quicker, when dismissed. */
export function receiptAway(toast: Element): Animation | null {
  return play(toast, [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], {
    duration: DURATION.pageOut,
    easing: EASE.in,
    fill: "forwards",
  });
}
