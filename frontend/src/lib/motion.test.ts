import { beforeEach, describe, expect, it, vi } from "vitest";
import { hasWebGL, readingLine, storyProgress } from "./motion";

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("hasWebGL", () => {
  it("is true when a context can be created, and hands that context back", () => {
    const loseContext = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      getExtension: () => ({ loseContext }),
    } as unknown as RenderingContext);

    expect(hasWebGL()).toBe(true);
    expect(loseContext).toHaveBeenCalled();
  });

  it("falls back to WebGL 1 when WebGL 2 is refused", () => {
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockImplementation(
        (kind: string) => (kind === "webgl" ? { getExtension: () => null } : null) as unknown as RenderingContext
      );

    expect(hasWebGL()).toBe(true);
    expect(getContext).toHaveBeenCalledWith("webgl");
  });

  it("is false when no context is available", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    expect(hasWebGL()).toBe(false);
  });

  it("is false when asking throws, as some locked-down browsers do", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(hasWebGL()).toBe(false);
  });
});

describe("storyProgress", () => {
  // A 1000px list read against a line 400px down the viewport.
  it("is 0 until the list's top reaches the reading line", () => {
    expect(storyProgress(401, 1000, 400)).toBe(0);
    expect(storyProgress(400, 1000, 400)).toBe(0);
  });

  it("is the share of the list that has crossed the line", () => {
    // Top 250px above the line: a quarter read — the middle of step 2 of 5
    // would be 0.3, so this sits in step 2.
    expect(storyProgress(150, 1000, 400)).toBeCloseTo(0.25);
    expect(storyProgress(-100, 1000, 400)).toBeCloseTo(0.5);
  });

  it("stops at 1 once the whole list has passed", () => {
    expect(storyProgress(-600, 1000, 400)).toBe(1);
    expect(storyProgress(-5000, 1000, 400)).toBe(1);
  });

  it("is 0 for a list with no height, rather than dividing by it", () => {
    expect(storyProgress(0, 0, 400)).toBe(0);
  });
});

describe("readingLine", () => {
  it("is the middle of the screen when nothing covers the copy", () => {
    expect(readingLine(800, 0)).toBe(400);
  });

  it("is the middle of the space below a band pinned across the top", () => {
    // A band ending 400px down an 800px screen leaves 400–800 to read in.
    expect(readingLine(800, 400)).toBe(600);
  });

  it("ignores a band that has scrolled away, and caps one that covers most of the screen", () => {
    expect(readingLine(800, -50)).toBe(400);
    expect(readingLine(800, 790)).toBe(640);
  });
});
