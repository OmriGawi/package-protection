import { afterEach, describe, expect, it } from "vitest";
import css from "../index.css?raw";
import "../index.css";
import { animations, installAnimations, prefersReducedMotion, removeMotionSupport } from "../test/motion";
import {
  DISTANCE,
  DURATION,
  EASE,
  FILE_IN_MAX_SPREAD,
  fileInDelays,
  inlineSign,
  motionAllowed,
  pageIn,
  stampIn,
} from "./motion";

afterEach(() => {
  removeMotionSupport();
});

/** Every number below the "design study" comments is taken from design
 *  direction A's in-app translation table (the Seal study), not from
 *  motion.ts — that is the oracle these tests hold the code to. */

describe("motionAllowed", () => {
  it("is off where matchMedia does not exist, so the final state shows", () => {
    installAnimations();
    expect(motionAllowed()).toBe(false);
  });

  it("is off where the Web Animations API does not exist", () => {
    prefersReducedMotion(false);
    expect(motionAllowed()).toBe(false);
  });

  it("is off when the OS asks for reduced motion", () => {
    prefersReducedMotion(true);
    installAnimations();
    expect(motionAllowed()).toBe(false);
  });

  it("is on otherwise", () => {
    prefersReducedMotion(false);
    installAnimations();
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

describe("fileInDelays", () => {
  it("starts rows 35ms apart", () => {
    // Design study: "35ms apart".
    expect(fileInDelays(4)).toEqual([0, 35, 70, 105]);
  });

  it("caps the whole cascade at 300ms on a long page", () => {
    // Design study: "the whole cascade capped at 300ms". 20 rows at 35ms
    // apart would start the last one at 665ms.
    const delays = fileInDelays(20);
    expect(delays.at(-1)).toBe(300);
    expect(FILE_IN_MAX_SPREAD).toBe(300);
    expect([...delays].sort((a, b) => a - b)).toEqual(delays);
  });
});

describe("stampIn", () => {
  function cell() {
    const row = document.createElement("tr");
    const stamp = document.createElement("span");
    row.append(stamp);
    return { row, stamp };
  }

  it("comes down large and faint, hits flattened, and settles at an angle", () => {
    prefersReducedMotion(false);
    installAnimations();
    const { row, stamp } = cell();

    stampIn(stamp, row);

    // Design study: scale 1.6 → 0.96 → 1, rotate −11° → −4°, fade in over
    // 260ms, impact then outQuart.
    const [landing] = animations();
    expect(landing.element).toBe(stamp);
    expect(landing.options.duration).toBe(260);
    expect(landing.keyframes).toEqual([
      { opacity: 0, transform: "scale(1.6) rotate(-11deg)", easing: "cubic-bezier(0.55, 0, 0.9, 0.45)" },
      { opacity: 1, transform: "scale(0.96) rotate(-4deg)", offset: 0.72, easing: "cubic-bezier(0.25, 1, 0.5, 1)" },
      { opacity: 1, transform: "scale(1) rotate(-4deg)" },
    ]);
  });

  it("makes the row take the blow just after contact", () => {
    prefersReducedMotion(false);
    installAnimations();
    const { row, stamp } = cell();

    stampIn(stamp, row);

    // Design study: the row thuds 2px over 180ms starting at +190ms.
    const thud = animations().find((entry) => entry.element === row)!;
    expect(thud.options).toMatchObject({ duration: 180, delay: 190 });
    expect(thud.keyframes.map((frame) => frame.transform)).toEqual([
      "translateY(0)",
      "translateY(2px)",
      "translateY(0)",
    ]);
  });

  it("does nothing at all with reduced motion", () => {
    prefersReducedMotion(true);
    installAnimations();
    const { row, stamp } = cell();

    expect(stampIn(stamp, row)).toEqual([]);
    expect(animations()).toHaveLength(0);
  });

  it("settles at the same angle the stylesheet rests the stamp at", () => {
    // The animation ends and hands the stamp back to `.stamp`; if the two
    // angles differed the stamp would jump as it finished.
    prefersReducedMotion(false);
    installAnimations();
    const { row, stamp } = cell();
    stamp.className = "stamp";
    document.body.append(row);

    stampIn(stamp, row);

    const resting = getComputedStyle(stamp).transform;
    expect(resting).toBe("rotate(-4deg)");
    expect(animations()[0].keyframes.at(-1)!.transform).toBe(`scale(1) ${resting}`);
    row.remove();
  });
});

describe("pageIn", () => {
  it("slides in 24px from the inline end — from the left in RTL", () => {
    prefersReducedMotion(false);
    installAnimations();
    const page = document.createElement("div");
    page.style.direction = "rtl";
    document.body.append(page);

    pageIn(page);

    // Design study: "slides 24px in from the inline-end and fades over 360ms".
    const [entry] = animations();
    expect(entry.options.duration).toBe(360);
    expect(entry.keyframes[0]).toMatchObject({ opacity: 0, transform: "translateX(-24px)" });
    page.remove();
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
  it("presses and eases the way motion.ts does", () => {
    const tokens = rootTokens(css);
    // Design study: "Press: 3px down in 120ms".
    expect(milliseconds(tokens["motion-press"])).toBe(DURATION.press);
    expect(DURATION.press).toBe(120);
    expect(tokens["press-depth"]).toBe(`${DISTANCE.press}px`);
    expect(DISTANCE.press).toBe(3);
    expect(milliseconds(tokens["motion-hover"])).toBe(DURATION.hover);
    expect(tokens["ease-out-quart"]).toBe(EASE.outQuart);
  });
});
