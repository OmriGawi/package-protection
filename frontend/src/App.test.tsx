import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import * as apiClient from "./api/client";
import { animations, finishAll, installAnimations, prefersReducedMotion, removeMotionSupport } from "./test/motion";

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(apiClient, "listDeliveries").mockResolvedValue({
    items: [],
    total: 0,
    page: 1,
    pageSize: 20,
  });
});

afterEach(() => {
  removeMotionSupport();
});

function renderApp() {
  return render(
    <MemoryRouter initialEntries={["/deliveries"]}>
      <App />
    </MemoryRouter>
  );
}

describe("App shell", () => {
  it("offers a skip link that lands on the main landmark", async () => {
    renderApp();

    await waitFor(() => expect(screen.getByRole("main")).toBeInTheDocument());

    // The link is the first thing a keyboard user reaches, and its target has
    // to exist or the skip goes nowhere.
    const skip = screen.getByRole("link", { name: "דילוג לתוכן הראשי" });
    expect(skip).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
  });

  it("marks the page the header nav is on", async () => {
    renderApp();

    const current = await screen.findByRole("link", { name: "המשלוחים שלי" });
    // The sliding pill is measured from the DOM and never appears under jsdom,
    // so the class is what says which link it would be sitting on.
    expect(current.className).toContain("is-active");
    expect(screen.getByRole("link", { name: "לוח בקרה" }).className).not.toContain("is-active");
  });

  it("names the main landmark", async () => {
    renderApp();

    await waitFor(() =>
      expect(screen.getByRole("main", { name: "תוכן ראשי" })).toBeInTheDocument()
    );
  });
});

describe("moving between pages", () => {
  beforeEach(() => {
    vi.spyOn(apiClient, "listPackages").mockResolvedValue({
      items: [],
      stats: { total: 0, opened: 0, inconclusive: 0, checkFailed: 0, pending: 0 },
      total: 0,
      page: 1,
      pageSize: 20,
    });
  });

  const heading = (name: string) => screen.queryByRole("heading", { level: 1, name });

  it("lets the page being left step aside before the next one arrives", async () => {
    prefersReducedMotion(false);
    installAnimations();
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(heading("המשלוחים שלי")).toBeInTheDocument());

    await user.click(screen.getByRole("link", { name: "לוח בקרה" }));

    // Mid-exit: still the old page, but one the user has already left — it
    // takes no more clicks — while the header still does.
    expect(heading("המשלוחים שלי")).toBeInTheDocument();
    expect(screen.getByRole("main").firstElementChild).toHaveAttribute("inert");
    expect(screen.getByRole("link", { name: "לוח בקרה" })).not.toHaveAttribute("inert");
    const exit = animations().at(-1)!;
    expect(exit.options.duration).toBe(220);

    await finishAll();
    expect(heading("לוח בקרה")).toBeInTheDocument();
    expect(screen.getByRole("main").firstElementChild).not.toHaveAttribute("inert");
    expect(heading("המשלוחים שלי")).not.toBeInTheDocument();
    // …and it arrives, in the same place, with its own entrance.
    const entrance = animations().filter((entry) => entry.element === exit.element).at(-1)!;
    expect(entrance.options.duration).toBe(360);
  });

  it("follows the root redirect without an exit", async () => {
    prefersReducedMotion(false);
    installAnimations();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    // `/` renders nothing, so there is no page to step aside: the deliveries
    // page is there at once, and nothing has played the 220ms exit.
    expect(heading("המשלוחים שלי")).toBeInTheDocument();
    expect(screen.getByRole("main").firstElementChild).not.toHaveAttribute("inert");
    expect(animations().filter((entry) => entry.options.duration === 220)).toHaveLength(0);
  });

  it("swaps pages at once with reduced motion", async () => {
    prefersReducedMotion(true);
    installAnimations();
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(heading("המשלוחים שלי")).toBeInTheDocument());

    await user.click(screen.getByRole("link", { name: "לוח בקרה" }));

    expect(heading("לוח בקרה")).toBeInTheDocument();
    expect(animations()).toHaveLength(0);
  });
});
