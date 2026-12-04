import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Package } from "../api/client";
import { animationsOf, installAnimations, prefersReducedMotion, removeMotionSupport } from "../test/motion";
import { VerdictBadge } from "./VerdictBadge";

afterEach(() => {
  removeMotionSupport();
});

type Status = Pick<Package, "workflowStatus" | "verdict" | "verdictSource">;
const checking: Status = { workflowStatus: "CHECKING", verdict: null, verdictSource: null };
const opened: Status = { workflowStatus: "RECEIVED", verdict: "OPENED", verdictSource: "API" };
const inconclusive: Status = { workflowStatus: "RECEIVED", verdict: "INCONCLUSIVE", verdictSource: "API" };
const confirmedIntact: Status = { workflowStatus: "RECEIVED", verdict: "INTACT", verdictSource: "MANUAL" };
const failed: Status = { workflowStatus: "CHECK_FAILED", verdict: null, verdictSource: null };

/** Rendered in a table row, as on the page, so the stamp has a row to hit. */
function inRow(pkg: Status) {
  return (
    <table>
      <tbody>
        <tr>
          <td>
            <VerdictBadge pkg={pkg} />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function motionOn() {
  prefersReducedMotion(false);
  installAnimations();
}

describe("VerdictBadge", () => {
  it("shows the spinner while the check runs", () => {
    render(inRow(checking));
    expect(screen.getByText("מבצע בדיקה…")).toBeInTheDocument();
  });

  it("prints a verdict as a stamp in the verdict's color", () => {
    render(inRow(opened));

    const stamp = screen.getByText("נפתחה");
    expect(stamp).toHaveClass("stamp");
    expect(stamp).toHaveStyle({ color: "var(--red)" });
  });

  it("keeps the ordinary badge for a failed check, which is not a verdict", () => {
    render(inRow(failed));
    expect(screen.getByText("שגיאה בבדיקה")).not.toHaveClass("stamp");
  });

  it("lands the stamp, and thuds the row, when the result replaces the spinner", () => {
    motionOn();
    const { rerender } = render(inRow(checking));
    rerender(inRow(opened));

    const stamp = screen.getByText("נפתחה");
    expect(animationsOf(stamp)).toHaveLength(1);
    expect(animationsOf(stamp.closest("tr")!)).toHaveLength(1);
  });

  it("does not replay a result that was already in when the page loaded", () => {
    motionOn();
    render(inRow(opened));

    expect(animationsOf(screen.getByText("נפתחה"))).toHaveLength(0);
  });

  it("shows the result as it is, without moving it, with reduced motion", () => {
    prefersReducedMotion(true);
    installAnimations();
    const { rerender } = render(inRow(checking));
    rerender(inRow(opened));

    expect(screen.getByText("נפתחה")).toBeVisible();
    expect(animationsOf(screen.getByText("נפתחה"))).toHaveLength(0);
  });

  it("strikes through an overridden verdict and lands the new one beside it", () => {
    motionOn();
    const { rerender } = render(inRow(inconclusive));
    rerender(inRow(confirmedIntact));

    // The old verdict stays, as removed text, so the custody trail is visible.
    const old = screen.getByText("דורש בדיקה").closest("del")!;
    expect(old).toBeInTheDocument();
    const rule = old.querySelector(".stamp-strike")!;
    expect(animationsOf(rule)).toHaveLength(1);

    // The new stamp waits for the rule to finish drawing.
    const [landing] = animationsOf(screen.getByText("תקינה"));
    expect(landing.options.delay).toBe(animationsOf(rule)[0].options.duration);
  });

  it("lands a confirmed verdict once, without striking it through", () => {
    motionOn();
    const { rerender, container } = render(inRow(opened));
    rerender(inRow({ ...opened, verdictSource: "MANUAL" }));

    // Confirming the tamper check's verdict replaces nothing, so there is no
    // trail: one stamp, stamped down again with its row.
    expect(container.querySelector("del")).toBeNull();
    expect(screen.queryByText("(הוחלף)", { exact: false })).toBeNull();
    const stamp = screen.getByText("נפתחה");
    expect(animationsOf(stamp)).toHaveLength(1);
    expect(animationsOf(stamp.closest("tr")!)).toHaveLength(1);
  });

  it("keeps the struck-through trail with reduced motion, just without drawing it", () => {
    prefersReducedMotion(true);
    installAnimations();
    const { rerender } = render(inRow(inconclusive));
    rerender(inRow(confirmedIntact));

    expect(screen.getByText("דורש בדיקה").closest("del")).toBeInTheDocument();
    expect(screen.getByText("תקינה")).toHaveClass("stamp");
  });
});
