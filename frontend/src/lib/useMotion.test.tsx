import { render, screen } from "@testing-library/react";
import { gsap } from "gsap";
import { useRef } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { finishAllTweens, prefersReducedMotion, removeMatchMedia } from "../test/motion";
import { useCountUp, useStaggerInOnce } from "./useMotion";

afterEach(() => {
  removeMatchMedia();
  gsap.globalTimeline.clear();
});

function Counter({ value }: { value: number | null }) {
  return <span data-testid="count">{useCountUp(value) ?? "—"}</span>;
}

describe("useCountUp", () => {
  it("shows the final number on the first frame with reduced motion", () => {
    prefersReducedMotion(true);
    const { rerender } = render(<Counter value={null} />);
    rerender(<Counter value={1700} />);

    expect(screen.getByTestId("count")).toHaveTextContent("1700");
  });

  it("counts up from zero, and lands exactly on the value", () => {
    prefersReducedMotion(false);
    const { rerender } = render(<Counter value={null} />);
    rerender(<Counter value={1700} />);

    expect(screen.getByTestId("count")).toHaveTextContent("0");
    finishAllTweens();
    expect(screen.getByTestId("count")).toHaveTextContent("1700");
  });

  it("counts only once — a later value snaps", () => {
    prefersReducedMotion(false);
    const { rerender } = render(<Counter value={null} />);
    rerender(<Counter value={12} />);
    finishAllTweens();

    rerender(<Counter value={13} />);
    expect(screen.getByTestId("count")).toHaveTextContent("13");
  });
});

function Table({ rows }: { rows: string[] | null }) {
  const body = useRef<HTMLTableSectionElement>(null);
  useStaggerInOnce(body, rows !== null);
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

describe("useStaggerInOnce", () => {
  const rowOf = (text: string) => screen.getByText(text).closest("tr")!;

  it("staggers the first rows in, and not the rows a filter swaps in later", () => {
    prefersReducedMotion(false);
    const { rerender } = render(<Table rows={null} />);
    rerender(<Table rows={["a", "b"]} />);

    expect(gsap.getTweensOf(rowOf("a"))).toHaveLength(1);

    rerender(<Table rows={["c"]} />);
    expect(gsap.getTweensOf(rowOf("c"))).toHaveLength(0);
  });

  it("leaves the rows alone with reduced motion", () => {
    prefersReducedMotion(true);
    const { rerender } = render(<Table rows={null} />);
    rerender(<Table rows={["a"]} />);

    expect(gsap.getTweensOf(rowOf("a"))).toHaveLength(0);
    expect(rowOf("a").getAttribute("style")).toBeNull();
  });

  it("leaves no inline style behind once the rows have arrived", () => {
    prefersReducedMotion(false);
    const { rerender } = render(<Table rows={null} />);
    rerender(<Table rows={["a"]} />);
    finishAllTweens();

    expect(rowOf("a").style.opacity).toBe("");
    expect(rowOf("a").style.transform).toBe("");
  });
});
