import { render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { animationsOf, installAnimations, prefersReducedMotion, removeMotionSupport } from "../test/motion";
import { useFileInOnce, usePinNew } from "./useMotion";

afterEach(() => {
  removeMotionSupport();
});

function motionOn() {
  prefersReducedMotion(false);
  installAnimations();
}

function Table({ rows }: { rows: string[] | null }) {
  const body = useRef<HTMLTableSectionElement>(null);
  useFileInOnce(body, rows !== null);
  return (
    <table>
      <tbody ref={body}>
        {(rows ?? []).map((row) => (
          <tr key={row}>
            <td>{row}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

describe("useFileInOnce", () => {
  const rowOf = (text: string) => screen.getByText(text).closest("tr")!;

  it("files the first rows in, 35ms apart", () => {
    motionOn();
    const { rerender } = render(<Table rows={null} />);
    rerender(<Table rows={["a", "b"]} />);

    expect(animationsOf(rowOf("a"))[0].options.delay).toBe(0);
    expect(animationsOf(rowOf("b"))[0].options.delay).toBe(35);
  });

  it("does not file in the rows a filter swaps in later", () => {
    motionOn();
    const { rerender } = render(<Table rows={null} />);
    rerender(<Table rows={["a"]} />);
    rerender(<Table rows={["c"]} />);

    expect(animationsOf(rowOf("c"))).toHaveLength(0);
  });

  it("leaves the rows alone with reduced motion", () => {
    prefersReducedMotion(true);
    installAnimations();
    const { rerender } = render(<Table rows={null} />);
    rerender(<Table rows={["a"]} />);

    expect(animationsOf(rowOf("a"))).toHaveLength(0);
  });
});

function Board({ ids }: { ids: string[] }) {
  const grid = useRef<HTMLDivElement>(null);
  usePinNew(grid, ids);
  return (
    <div ref={grid}>
      {ids.map((id) => (
        <div key={id} data-pin={id}>
          {id}
        </div>
      ))}
    </div>
  );
}

describe("usePinNew", () => {
  it("pins only the photos added after it mounted", () => {
    motionOn();
    const { rerender } = render(<Board ids={["p1"]} />);
    rerender(<Board ids={["p1", "p2"]} />);

    expect(animationsOf(screen.getByText("p1"))).toHaveLength(0);
    // Design study: drops 12px and scales 1.04 → 1 over 320ms.
    const [pin] = animationsOf(screen.getByText("p2"));
    expect(pin.options.duration).toBe(320);
    expect(pin.keyframes[0].transform).toBe("translateY(-12px) scale(1.04)");
  });

  it("pins nothing with reduced motion", () => {
    prefersReducedMotion(true);
    installAnimations();
    const { rerender } = render(<Board ids={["p1"]} />);
    rerender(<Board ids={["p1", "p2"]} />);

    expect(animationsOf(screen.getByText("p2"))).toHaveLength(0);
  });
});
