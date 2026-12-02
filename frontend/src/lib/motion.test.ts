import { beforeEach, describe, expect, it, vi } from "vitest";
import { hasWebGL } from "./motion";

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
