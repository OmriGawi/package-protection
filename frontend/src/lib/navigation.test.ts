import { describe, expect, it } from "vitest";
import { currentDestination } from "./navigation";

const at = (url: string) => {
  const parsed = new URL(url, "http://app");
  return currentDestination(parsed.pathname, parsed.searchParams);
};

describe("currentDestination", () => {
  it("files each list screen under itself", () => {
    expect(at("/deliveries")).toBe("/deliveries");
    expect(at("/deliveries/new")).toBe("/deliveries");
    expect(at("/dashboard?filter=OPENED")).toBe("/dashboard");
  });

  it("files a delivery page under where it was opened from", () => {
    expect(at("/deliveries/dlv_1")).toBe("/deliveries");
    expect(at("/deliveries/dlv_1?package=2&from=dashboard")).toBe("/dashboard");
  });

  it("claims nothing for a URL outside both", () => {
    expect(at("/elsewhere")).toBeNull();
  });
});
