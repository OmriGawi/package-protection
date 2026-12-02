import { render, screen } from "@testing-library/react";
import { gsap } from "gsap";
import { afterEach, describe, expect, it } from "vitest";
import type { Package } from "../api/client";
import { prefersReducedMotion, removeMatchMedia } from "../test/motion";
import { VerdictBadge } from "./VerdictBadge";

afterEach(() => {
  removeMatchMedia();
  gsap.globalTimeline.clear();
});

type Status = Pick<Package, "workflowStatus" | "verdict">;
const checking: Status = { workflowStatus: "CHECKING", verdict: null };
const opened: Status = { workflowStatus: "RECEIVED", verdict: "OPENED" };

describe("VerdictBadge", () => {
  it("shows the spinner while the check runs", () => {
    render(<VerdictBadge pkg={checking} />);
    expect(screen.getByText("מבצע בדיקה…")).toBeInTheDocument();
  });

  it("plays the reveal when the result replaces the spinner", () => {
    prefersReducedMotion(false);
    const { rerender } = render(<VerdictBadge pkg={checking} />);
    rerender(<VerdictBadge pkg={opened} />);

    expect(gsap.getTweensOf(screen.getByText("נפתחה"))).not.toHaveLength(0);
  });

  it("does not replay a result that was already in when the page loaded", () => {
    prefersReducedMotion(false);
    render(<VerdictBadge pkg={opened} />);

    expect(gsap.getTweensOf(screen.getByText("נפתחה"))).toHaveLength(0);
  });

  it("shows the result as it is with reduced motion", () => {
    prefersReducedMotion(true);
    const { rerender } = render(<VerdictBadge pkg={checking} />);
    rerender(<VerdictBadge pkg={opened} />);

    const badge = screen.getByText("נפתחה");
    expect(gsap.getTweensOf(badge)).toHaveLength(0);
    expect(badge.style.opacity).toBe("");
  });
});
