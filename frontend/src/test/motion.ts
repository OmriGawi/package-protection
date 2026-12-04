import { act } from "@testing-library/react";
import { vi } from "vitest";

/**
 * jsdom has neither `matchMedia` nor the Web Animations API, and
 * `motionAllowed()` reads either one missing as "don't animate" — so every
 * other suite sees final states and never meets an animation. A test about
 * motion states what the OS says and installs a recording `element.animate`.
 */
export function prefersReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)" ? reduce : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

/** One `element.animate` call, as the stub saw it. */
export type Played = {
  element: Element;
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions;
  cancelled: boolean;
  finish: () => void;
  animation: Animation;
};

let played: Played[] = [];

/** Every animation started since `installAnimations()`. */
export function animations(): Played[] {
  return played;
}

/** The animations started on one element. */
export function animationsOf(element: Element): Played[] {
  return played.filter((entry) => entry.element === element);
}

/**
 * A stand-in for `element.animate` that records each call and finishes only
 * when told to, so a test can look at a transition mid-flight.
 */
export function installAnimations() {
  played = [];
  Element.prototype.animate = function (keyframes, options) {
    let resolve!: (animation: Animation) => void;
    let reject!: (error: unknown) => void;
    const finished = new Promise<Animation>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    finished.catch(() => {});
    const entry: Played = {
      element: this,
      keyframes: keyframes as Keyframe[],
      options: options as KeyframeAnimationOptions,
      cancelled: false,
      finish: () => resolve(entry.animation),
      animation: null as unknown as Animation,
    };
    entry.animation = {
      finished,
      cancel: () => {
        entry.cancelled = true;
        reject(new DOMException("cancelled", "AbortError"));
      },
    } as unknown as Animation;
    played.push(entry);
    return entry.animation;
  };
  Element.prototype.getAnimations = function () {
    return played.filter((entry) => entry.element === this && !entry.cancelled).map((entry) => entry.animation);
  };
}

/** Back to jsdom's defaults: no matchMedia, no Web Animations. */
export function removeMotionSupport() {
  // @ts-expect-error -- deliberately absent, as in jsdom
  delete window.matchMedia;
  // @ts-expect-error -- deliberately absent, as in jsdom
  delete Element.prototype.animate;
  // @ts-expect-error -- deliberately absent, as in jsdom
  delete Element.prototype.getAnimations;
  played = [];
}

/** Lets every recorded animation run to its end, as if the user had waited. */
export async function finishAll() {
  await act(async () => {
    for (const entry of played) entry.finish();
  });
}
