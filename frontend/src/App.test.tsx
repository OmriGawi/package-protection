import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import * as apiClient from "./api/client";

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(apiClient, "listDeliveries").mockResolvedValue({
    items: [],
    total: 0,
    page: 1,
    pageSize: 20,
  });
});

function renderApp(url = "/deliveries") {
  return render(
    <MemoryRouter initialEntries={[url]}>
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

  it("marks the page the rail is on", async () => {
    renderApp();

    const current = await screen.findByRole("link", { name: "המשלוחים שלי" });
    expect(current.className).toContain("is-active");
    expect(current).toHaveAttribute("aria-current", "page");
    const other = screen.getByRole("link", { name: "לוח בקרה" });
    expect(other.className).not.toContain("is-active");
    expect(other).not.toHaveAttribute("aria-current");
  });

  it("keeps the dashboard lit on a delivery opened from it", async () => {
    // The back link on that page says "חזרה ללוח הבקרה"; a path-prefix match
    // would light המשלוחים שלי beside it.
    vi.spyOn(apiClient, "getDelivery").mockReturnValue(new Promise(() => {}));
    renderApp("/deliveries/dlv_1?package=1&from=dashboard");

    const dashboard = await screen.findByRole("link", { name: "לוח בקרה" });
    expect(dashboard).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "המשלוחים שלי" })).not.toHaveAttribute("aria-current");
  });

  it("names the main landmark", async () => {
    renderApp();

    await waitFor(() =>
      expect(screen.getByRole("main", { name: "תוכן ראשי" })).toBeInTheDocument()
    );
  });
});
