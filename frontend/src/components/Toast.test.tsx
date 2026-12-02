import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { gsap } from "gsap";
import { afterEach, describe, expect, it, vi } from "vitest";
import { finishAllTweens, prefersReducedMotion, removeMatchMedia } from "../test/motion";
import { Toast } from "./Toast";

afterEach(() => {
  removeMatchMedia();
  gsap.globalTimeline.clear();
});

describe("Toast", () => {
  it("closes at once with reduced motion", async () => {
    prefersReducedMotion(true);
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(<Toast title="נשמר" onDismiss={onDismiss} />);

    await user.click(screen.getByRole("button", { name: "סגירת ההודעה" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("fades out first, then closes", async () => {
    prefersReducedMotion(false);
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(<Toast title="נשמר" onDismiss={onDismiss} />);

    await user.click(screen.getByRole("button", { name: "סגירת ההודעה" }));
    expect(onDismiss).not.toHaveBeenCalled();
    finishAllTweens();
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
