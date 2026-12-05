import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useThemeTokens } from "./themeTokens";

const NAMES = ["brand"] as const;

afterEach(() => {
  document.documentElement.style.removeProperty("--brand");
  document.documentElement.removeAttribute("data-theme");
});

describe("useThemeTokens", () => {
  it("reads a token's color, keeping only the #rrggbb part", () => {
    document.documentElement.style.setProperty("--brand", "#112233cc");
    const { result } = renderHook(() => useThemeTokens(NAMES));
    expect(result.current.brand).toBe("#112233");
  });

  it("keeps the same object when a theme switch changes nothing it reads", async () => {
    document.documentElement.style.setProperty("--brand", "#112233");
    const { result } = renderHook(() => useThemeTokens(NAMES));
    const first = result.current;

    await act(async () => {
      document.documentElement.setAttribute("data-theme", "dark");
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    // Same identity: the 3D scene keys its texture rebuilds on it.
    expect(result.current).toBe(first);
  });

  it("hands over the new value when a theme switch changes it", async () => {
    document.documentElement.style.setProperty("--brand", "#112233");
    const { result } = renderHook(() => useThemeTokens(NAMES));

    act(() => {
      document.documentElement.style.setProperty("--brand", "#445566");
      document.documentElement.setAttribute("data-theme", "dark");
    });

    await waitFor(() => expect(result.current.brand).toBe("#445566"));
  });
});
