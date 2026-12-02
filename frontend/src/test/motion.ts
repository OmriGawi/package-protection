import { gsap } from "gsap";
import { act } from "@testing-library/react";
import { vi } from "vitest";

/**
 * jsdom has no `matchMedia`, which `motionAllowed()` reads as "don't animate"
 * — so every other suite sees final states and never meets GSAP. A test about
 * motion states what the OS says, the way ThemeToggle's tests do for dark mode.
 */
export function prefersReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)" ? reduce : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

export function removeMatchMedia() {
  // @ts-expect-error -- deliberately back to jsdom's default, where it is absent
  delete window.matchMedia;
}

/** Plays every running tween to its end, as if the user had waited. */
export function finishAllTweens() {
  act(() => {
    for (const child of gsap.globalTimeline.getChildren(true, true, true)) child.progress(1);
  });
}
