import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { animationsOf, finishAll, installAnimations, prefersReducedMotion, removeMotionSupport } from "../test/motion";
import { Toast } from "./Toast";

afterEach(() => {
  removeMotionSupport();
});

describe("Toast", () => {
  it("slips out like a receipt, top edge first", () => {
    prefersReducedMotion(false);
    installAnimations();
    render(<Toast title="נשמר" onDismiss={vi.fn()} />);

    // Design study: "clip-path inset from the top, 300ms".
    const [receipt] = animationsOf(screen.getByRole("status"));
    expect(receipt.options.duration).toBe(300);
    expect(receipt.keyframes.map((frame) => frame.clipPath)).toEqual(["inset(0 0 100% 0)", "inset(0 0 0 0)"]);
  });

  it("closes at once with reduced motion", async () => {
    prefersReducedMotion(true);
    installAnimations();
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(<Toast title="נשמר" onDismiss={onDismiss} />);

    await user.click(screen.getByRole("button", { name: "סגירת ההודעה" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("is torn back off first, then closes — once, however many clicks", async () => {
    prefersReducedMotion(false);
    installAnimations();
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(<Toast title="נשמר" onDismiss={onDismiss} />);

    const close = screen.getByRole("button", { name: "סגירת ההודעה" });
    await user.click(close);
    await user.click(close);
    expect(onDismiss).not.toHaveBeenCalled();
    await finishAll();
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
