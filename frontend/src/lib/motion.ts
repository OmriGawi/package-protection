import { gsap } from "gsap";
import type { Verdict } from "../api/client";

/**
 * The app's motion language, in one place.
 *
 * This is a work tool people sit in all day, so every movement here is short
 * and only ever confirms something that already happened — content is in the
 * DOM, focusable and clickable from the first frame, and an animation never
 * holds anything back. Nothing tweens `pointer-events`, `visibility` or
 * `display`, and nothing waits on a tween before handing control back.
 *
 * `index.css` carries the CSS half of the same language (hover, press, the
 * skeleton) as `--motion-*` and `--ease-*` tokens; `motion.test.ts` holds the
 * two copies to the same numbers.
 */

/** Seconds, because that is what GSAP takes. */
export const DURATION = {
  /** Press feedback and hover — has to feel instantaneous. */
  fast: 0.12,
  /** A dialog, a toast, one row. */
  base: 0.2,
  /** A whole page arriving. */
  page: 0.28,
  /** The dashboard counters. The longest thing here, and still under a second. */
  count: 0.7,
} as const;

/** Successive table rows start this far apart. */
export const ROW_STAGGER = 0.03;
/** …but a full page of rows never takes longer than this to start, so a
 *  100-row page is not a slow ripple. */
export const ROW_STAGGER_MAX = 0.3;

/** How far something travels on its way in, in px. Small: it should read as
 *  arriving, not as flying across the screen. */
export const DISTANCE = {
  page: 12,
  row: 6,
  toast: 12,
} as const;

/** GSAP ease names, with the CSS equivalent beside each for `index.css`. */
export const EASE = {
  /** Decelerating — most entrances. CSS: cubic-bezier(0.22, 1, 0.36, 1). */
  out: "expo.out",
  /** A small overshoot that settles. CSS: cubic-bezier(0.34, 1.56, 0.64, 1). */
  pop: "back.out(1.7)",
  /** Leaving. CSS: cubic-bezier(0.4, 0, 1, 1). */
  in: "power2.in",
} as const;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Whether to animate at all. Read on every call rather than once, so turning
 * reduced motion on in the OS takes effect on the next thing that moves.
 *
 * No `matchMedia` — jsdom, an embedded webview — counts as "don't": the final
 * state is always correct on its own, so the safe default is to show it.
 */
export function motionAllowed(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return !window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * +1 when the element lays out left-to-right, -1 when right-to-left.
 *
 * Multiply a horizontal offset by this and the motion mirrors with the text:
 * "comes in from the inline end" is from the right in English and from the
 * left in this Hebrew app. Read from the element rather than assumed, so a
 * `dir="ltr"` island (a reference number) moves the way it reads.
 */
export function inlineSign(element: Element): 1 | -1 {
  return getComputedStyle(element).direction === "rtl" ? -1 : 1;
}

/** Total stagger spread for `count` rows: ROW_STAGGER apart, capped. */
export function staggerAmount(count: number): number {
  return Math.min(ROW_STAGGER_MAX, Math.max(0, count - 1) * ROW_STAGGER);
}

/** The outcome a verdict reveal is dressed for. CHECK_FAILED is not a verdict
 *  (DESIGN.md §3) but lands in the same cell, so it gets the plainest one. */
export type RevealKind = Verdict | "CHECK_FAILED";

/**
 * Plays the arrival of a tamper-check result on its badge, distinct per
 * outcome and all of it over in about a third of a second:
 *
 * - INTACT settles in with a small overshoot — the good news, said once.
 * - OPENED arrives and gives one short horizontal shudder — enough to catch an
 *   eye that was elsewhere on the page, not an alarm.
 * - INCONCLUSIVE arrives and dims once — "look again", which is what it asks.
 * - CHECK_FAILED just fades in: an operational hiccup, not news about the box.
 *
 * Returns the timeline (for tests), or null when motion is off — in which
 * case the badge was never touched and is already in its final state.
 */
export function revealVerdict(element: Element, kind: RevealKind): gsap.core.Timeline | null {
  if (!motionAllowed()) return null;
  const timeline = gsap.timeline({
    // Leaves no inline style behind, so the badge ends up styled exactly as
    // if it had never moved — including under a theme switch mid-reveal.
    onComplete: () => {
      gsap.set(element, { clearProps: "opacity,transform" });
    },
  });

  switch (kind) {
    case "INTACT":
      timeline.fromTo(
        element,
        { opacity: 0, scale: 0.8 },
        { opacity: 1, scale: 1, duration: DURATION.page, ease: EASE.pop }
      );
      break;
    case "OPENED":
      timeline
        .fromTo(element, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: DURATION.base, ease: EASE.out })
        // Symmetric, so it reads the same in RTL and LTR.
        .to(element, { keyframes: { x: [0, -3, 3, -2, 0] }, duration: DURATION.page, ease: "none" });
      break;
    case "INCONCLUSIVE":
      timeline
        .fromTo(element, { opacity: 0 }, { opacity: 1, duration: DURATION.base, ease: EASE.out })
        .to(element, { keyframes: { opacity: [1, 0.55, 1] }, duration: DURATION.page, ease: "sine.inOut" });
      break;
    default:
      timeline.fromTo(element, { opacity: 0 }, { opacity: 1, duration: DURATION.base, ease: EASE.out });
  }
  return timeline;
}
