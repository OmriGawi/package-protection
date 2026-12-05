import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import * as apiClient from "./api/client";

// The entry page's chunk failing to load, as it does when a deploy replaces
// the hashed file under an open tab or a proxy drops the request.
vi.mock("./pages/WelcomePage", () => {
  throw new Error("Failed to fetch dynamically imported module");
});

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(apiClient, "listDeliveries").mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
  // React reports the caught load error to the console; that is expected here.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("App when the entry page cannot load", () => {
  it("sends the root URL to the work screens instead of a blank page", async () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    const current = await screen.findByRole("link", { name: "המשלוחים שלי" });
    expect(current.className).toContain("is-active");
    expect(screen.getByRole("main", { name: "תוכן ראשי" })).toBeInTheDocument();
  });
});
