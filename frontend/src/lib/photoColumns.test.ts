import { describe, expect, it } from "vitest";
import { photoColumns } from "./display";

describe("photoColumns", () => {
  it("puts a minimum set of four on one row", () => {
    expect(photoColumns(4)).toBe(4);
  });

  it("never leaves a lone photo on the last row", () => {
    // Four-and-one is what a fixed four-column grid does with five photos.
    expect(photoColumns(5)).toBe(3);
    expect(photoColumns(6)).toBe(3);
    expect(photoColumns(7)).toBe(4);
    expect(photoColumns(9)).toBe(3);
    // Up to twelve, which is past any set taken in practice. Thirteen leaves one
    // over whatever the width — 13 is 1 more than a multiple of 4, 3 and 2.
    for (let count = 4; count <= 12; count++) {
      const columns = photoColumns(count);
      expect(columns, `${count} photos`).toBeLessThanOrEqual(4);
      const lastRow = count % columns || columns;
      expect(lastRow, `${count} photos`).toBeGreaterThan(1);
    }
  });

  it("keeps a short set at quarter width rather than stretching it", () => {
    expect(photoColumns(1)).toBe(4);
  });
});
