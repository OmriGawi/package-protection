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

function renderApp(path = "/deliveries") {
  return render(
    <MemoryRouter initialEntries={[path]}>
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

  it("lands on the entry page at the root URL", async () => {
    renderApp("/");

    // Lazy-loaded, so it arrives a tick after the shell.
    expect(
      await screen.findByRole("heading", { level: 1, name: "יודעים אם החבילה נפתחה בדרך." })
    ).toBeInTheDocument();
    // Its own header, not the work screens' nav.
    expect(screen.queryByRole("link", { name: "המשלוחים שלי", current: "page" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "כניסה למערכת" })).toHaveAttribute("href", "/deliveries");
    // The skip link still has somewhere to land.
    expect(screen.getByRole("main", { name: "תוכן ראשי" })).toHaveAttribute("id", "main");
  });

  it("keeps the header on an unknown path, so the way back stays on screen", () => {
    renderApp("/no-such-page");

    expect(screen.getByRole("link", { name: "המשלוחים שלי" })).toHaveAttribute("href", "/deliveries");
    expect(screen.getByRole("main", { name: "תוכן ראשי" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /יודעים אם החבילה/ })).not.toBeInTheDocument();
  });
});
