import { gsap } from "gsap";
import { afterEach, describe, expect, it } from "vitest";
import css from "../index.css?raw";
import { prefersReducedMotion, removeMatchMedia } from "../test/motion";
import { DURATION, inlineSign, motionAllowed, revealVerdict, staggerAmount, ROW_STAGGER_MAX } from "./motion";

afterEach(() => {
  removeMatchMedia();
  gsap.globalTimeline.clear();
});

describe("motionAllowed", () => {
  it("is off where matchMedia does not exist, so the final state shows", () => {
    removeMatchMedia();
    expect(motionAllowed()).toBe(false);
  });

  it("is off when the OS asks for reduced motion", () => {
    prefersReducedMotion(true);
    expect(motionAllowed()).toBe(false);
  });

  it("is on otherwise", () => {
    prefersReducedMotion(false);
    expect(motionAllowed()).toBe(true);
  });
});

describe("inlineSign", () => {
  it("mirrors a horizontal offset in right-to-left text", () => {
    const rtl = document.createElement("div");
    rtl.style.direction = "rtl";
    const ltr = document.createElement("div");
    ltr.style.direction = "ltr";
    document.body.append(rtl, ltr);

    expect(inlineSign(rtl)).toBe(-1);
    expect(inlineSign(ltr)).toBe(1);

    rtl.remove();
    ltr.remove();
  });
});

describe("staggerAmount", () => {
  it("spaces rows evenly but caps a long page", () => {
    expect(staggerAmount(1)).toBe(0);
    expect(staggerAmount(5)).toBeCloseTo(0.12);
    expect(staggerAmount(100)).toBe(ROW_STAGGER_MAX);
  });
});

describe("revealVerdict", () => {
  function badge() {
    const element = document.createElement("span");
    document.body.append(element);
    return element;
  }

  it("does nothing at all with reduced motion", () => {
    prefersReducedMotion(true);
    const element = badge();

    expect(revealVerdict(element, "OPENED")).toBeNull();
    expect(element.getAttribute("style")).toBeNull();
  });

  it("gives each outcome its own reveal, every one of them brief", () => {
    prefersReducedMotion(false);
    const durations = (["INTACT", "OPENED", "INCONCLUSIVE", "CHECK_FAILED"] as const).map((kind) =>
      revealVerdict(badge(), kind)!.duration()
    );

    expect(new Set(durations.map((d) => d.toFixed(3))).size).toBeGreaterThan(1);
    for (const duration of durations) expect(duration).toBeLessThanOrEqual(0.5);
  });

  it("leaves no inline style behind once it has played", () => {
    prefersReducedMotion(false);
    const element = badge();

    revealVerdict(element, "OPENED")!.progress(1);

    expect(element.style.opacity).toBe("");
    expect(element.style.transform).toBe("");
  });
});

/** The custom properties the stylesheet declares unconditionally on `:root`,
 *  with comments stripped and a later declaration overriding an earlier one,
 *  as the cascade would. */
function rootTokens(source: string): Record<string, string> {
  const declarations = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const tokens: Record<string, string> = {};
  for (const [, body] of declarations.matchAll(/(?:^|\})\s*:root\s*\{([^}]*)\}/g)) {
    for (const [, name, value] of body.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
      tokens[name] = value.trim();
    }
  }
  return tokens;
}

/** A CSS <time> in milliseconds; NaN for anything that is not one. */
function milliseconds(value: string | undefined): number {
  const match = value?.match(/^(\d+(?:\.\d+)?)(ms|s)$/);
  if (!match) return NaN;
  return Number(match[1]) * (match[2] === "s" ? 1000 : 1);
}

describe("the CSS half of the motion language", () => {
  it("uses the same durations as the GSAP half", () => {
    const tokens = rootTokens(css);
    expect(milliseconds(tokens["motion-fast"])).toBeCloseTo(DURATION.fast * 1000);
    expect(milliseconds(tokens["motion-base"])).toBeCloseTo(DURATION.base * 1000);
  });
});
