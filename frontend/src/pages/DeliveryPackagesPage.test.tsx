import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DeliveryPackagesPage } from "./DeliveryPackagesPage";
import * as apiClient from "../api/client";

beforeAll(() => {
  URL.createObjectURL = vi.fn(() => "blob:mock");
});

beforeEach(() => {
  vi.restoreAllMocks();
});

function pkg(overrides: Partial<apiClient.Package> = {}): apiClient.Package {
  return {
    id: "p1",
    label: 1,
    workflowStatus: "SHIPPED",
    verdict: null,
    verdictSource: null,
    verdictOverriddenBy: null,
    overriddenAt: null,
    overrideNote: null,
    images: [
      { id: "i1", phase: "PRE_SHIP", sequence: 1 },
      { id: "i2", phase: "PRE_SHIP", sequence: 2 },
    ],
    ...overrides,
  };
}

function delivery(packages: apiClient.Package[]): apiClient.DeliveryDetail {
  return {
    id: "d1",
    internalNumber: 7,
    direction: "EXPORT",
    referenceNumber: "SHP-84213",
    status: "SUBMITTED",
    createdBy: "local-dev-user",
    createdAt: "2026-09-04T17:30:54.993Z",
    packages,
  };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/deliveries/d1"]}>
      <Routes>
        <Route path="/deliveries/:id" element={<DeliveryPackagesPage />} />
      </Routes>
    </MemoryRouter>
  );
}

const imageFiles = (count: number) =>
  Array.from({ length: count }, (_, i) => new File(["x"], `r-${i}.png`, { type: "image/png" }));

describe("DeliveryPackagesPage", () => {
  it("heads the page with the ERP reference, kept on the right of the RTL page", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(delivery([pkg()]));

    renderPage();

    // dir=ltr on the heading block would resolve text-align: start to the
    // left on an RTL page, opposite every other line; it rides on an inline
    // span instead.
    const heading = await screen.findByRole("heading", { level: 1, name: "SHP-84213" });
    const reference = screen.getByText("SHP-84213");
    expect(reference).toHaveAttribute("dir", "ltr");
    expect(reference.tagName).toBe("SPAN");
    expect(heading).not.toHaveAttribute("dir");
    expect(screen.getByText(/מס' משלוח #7/)).toBeInTheDocument();
  });

  it("offers the receive-photos action only for a shipped package", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(
      delivery([pkg(), pkg({ id: "p2", label: 2, workflowStatus: "RECEIVED", verdict: "INTACT" })])
    );

    renderPage();

    await waitFor(() => expect(screen.getByText("חבילה 1")).toBeInTheDocument());
    expect(screen.getAllByRole("button", { name: "העלאת תמונות קבלה" })).toHaveLength(1);
    expect(screen.getByText("תקינה")).toBeInTheDocument();
  });

  it("gates the receive upload at four photos, then submits and shows the check running", async () => {
    const checking = pkg({ workflowStatus: "CHECKING" });
    vi.spyOn(apiClient, "getDelivery")
      .mockResolvedValueOnce(delivery([pkg()]))
      .mockResolvedValue(delivery([checking]));
    const submitSpy = vi.spyOn(apiClient, "submitPostReceivePhotos").mockResolvedValue(checking);

    const user = userEvent.setup();
    renderPage();

    await waitFor(() => expect(screen.getByText("חבילה 1")).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "העלאת תמונות קבלה" }));

    const submit = screen.getByRole("button", { name: "שליחה לבדיקה" });
    expect(submit).toBeDisabled();

    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, imageFiles(4));
    await waitFor(() => expect(submit).toBeEnabled());

    await user.click(submit);

    await waitFor(() => expect(submitSpy).toHaveBeenCalledWith("p1", expect.arrayContaining([expect.any(File)])));
    // The verdict isn't known yet — the row says the check is running. The
    // text appears twice by design (workflow column and result badge), matching
    // the mockup, so this asserts presence rather than uniqueness.
    await waitFor(() => expect(screen.getAllByText("מבצע בדיקה…").length).toBeGreaterThan(0));
  });

  it("asks before dropping receive photos that have not been sent", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(
      delivery([pkg(), pkg({ id: "p2", label: 2 })])
    );
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => expect(screen.getByText("חבילה 1")).toBeInTheDocument());
    await user.click(screen.getAllByRole("button", { name: "העלאת תמונות קבלה" })[0]);
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, imageFiles(2));

    // Two photos picked and not submitted; clicking another package would bin
    // them, and they exist only in memory.
    await user.click(screen.getByRole("button", { name: "חבילה 2" }));

    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("מעבר לחבילה 2 ימחק אותן.");
    expect(within(dialog).getByRole("button", { name: "ביטול" })).toHaveFocus();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    // Still on the upload panel, photos intact.
    expect(screen.getByRole("button", { name: "שליחה לבדיקה" })).toBeInTheDocument();
  });

  it("drops them once the dialog is confirmed", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(
      delivery([pkg(), pkg({ id: "p2", label: 2 })])
    );
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => expect(screen.getByText("חבילה 1")).toBeInTheDocument());
    await user.click(screen.getAllByRole("button", { name: "העלאת תמונות קבלה" })[0]);
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, imageFiles(2));

    await user.click(screen.getByRole("button", { name: "חבילה 2" }));
    await user.click(screen.getByRole("button", { name: "מחיקת התמונות" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "שליחה לבדיקה" })).not.toBeInTheDocument();
  });

  it("polls while a check is running and opens the photos once a verdict lands", async () => {
    const getDelivery = vi
      .spyOn(apiClient, "getDelivery")
      .mockResolvedValueOnce(delivery([pkg({ workflowStatus: "CHECKING" })]))
      .mockResolvedValue(
        delivery([
          pkg({
            workflowStatus: "RECEIVED",
            verdict: "OPENED",
            images: [
              { id: "i1", phase: "PRE_SHIP", sequence: 1 },
              { id: "i3", phase: "POST_RECEIVE", sequence: 1 },
            ],
          }),
        ])
      );

    renderPage();

    await waitFor(() => expect(screen.getAllByText("מבצע בדיקה…").length).toBeGreaterThan(0));
    await waitFor(() => expect(screen.getByText("נפתחה")).toBeInTheDocument(), { timeout: 4000 });

    // The panel opens itself, so the verdict and its evidence arrive together.
    await waitFor(() => expect(screen.getByText("תמונות בקבלה")).toBeInTheDocument());

    // The arrival photos develop as it opens — from the moment each photo has
    // loaded, not from insertion, or a slow network spends the effect on an
    // empty mat.
    const arrival = screen.getByRole("heading", { name: "תמונות בקבלה" }).closest("section")!;
    expect(arrival).toHaveClass("is-developing");
    const photo = within(arrival).getByRole("img");
    expect(photo).not.toHaveAttribute("data-loaded");
    fireEvent.load(photo);
    expect(photo).toHaveAttribute("data-loaded");

    // Polling stops once nothing is in flight.
    const callsAfterResolve = getDelivery.mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    expect(getDelivery.mock.calls.length).toBe(callsAfterResolve);
  });

  it("retries a failed check without asking for the photos again", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(delivery([pkg({ workflowStatus: "CHECK_FAILED" })]));
    const retrySpy = vi.spyOn(apiClient, "retryTamperCheck").mockResolvedValue(pkg({ workflowStatus: "CHECKING" }));

    const user = userEvent.setup();
    renderPage();

    await waitFor(() => expect(screen.getAllByText("שגיאה בבדיקה").length).toBeGreaterThan(0));
    await user.click(screen.getByRole("button", { name: "ניסיון חוזר" }));

    expect(retrySpy).toHaveBeenCalledWith("p1");
    // No upload panel — the stored photos are re-checked as they are.
    expect(screen.queryByRole("button", { name: "שליחה לבדיקה" })).not.toBeInTheDocument();
  });

  it("does not bin photos picked for one package when another package's check resolves", async () => {
    const shipped = pkg({ id: "p1", label: 1 });
    const checking = pkg({ id: "p2", label: 2, workflowStatus: "CHECKING" });
    const resolved = pkg({ id: "p2", label: 2, workflowStatus: "RECEIVED", verdict: "INTACT" });
    vi.spyOn(apiClient, "getDelivery")
      .mockResolvedValueOnce(delivery([shipped, checking]))
      .mockResolvedValue(delivery([shipped, resolved]));

    const user = userEvent.setup();
    renderPage();

    await waitFor(() => expect(screen.getByRole("button", { name: "העלאת תמונות קבלה" })).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "העלאת תמונות קבלה" }));
    await user.upload(document.querySelector('input[type="file"]') as HTMLInputElement, imageFiles(4));
    await waitFor(() => expect(screen.getByText(/4 מתוך 4\+ מינימום/)).toBeInTheDocument());

    // Package 2's verdict lands while package 1's photos are sitting unsent.
    await waitFor(() => expect(screen.getByText("תקינה")).toBeInTheDocument(), { timeout: 4000 });

    // The upload panel is still open, with the photos still in it.
    expect(screen.getByText(/4 מתוך 4\+ מינימום/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "שליחה לבדיקה" })).toBeEnabled();
  });

  it("shows both photo sets, and says so when receiving photos don't exist yet", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(delivery([pkg()]));

    const user = userEvent.setup();
    renderPage();

    await waitFor(() => expect(screen.getByText("חבילה 1")).toBeInTheDocument());
    await user.click(screen.getByText("חבילה 1"));

    expect(screen.getByText("תמונות לפני משלוח")).toBeInTheDocument();
    expect(screen.getByText("טרם הועלו תמונות קבלה")).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getAllByRole("img")).toHaveLength(2);
  });

  it("marks every package row as clickable with a trailing chevron", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(
      delivery([pkg(), pkg({ id: "p2", label: 2, workflowStatus: "RECEIVED", verdict: "INTACT" })])
    );

    renderPage();

    await waitFor(() => expect(screen.getByText("חבילה 1")).toBeInTheDocument());
    const rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    for (const tableRow of rows) {
      // Last cell, after the action cell that holds the receive/retry button.
      const cells = tableRow.querySelectorAll("td");
      expect(cells[cells.length - 1].querySelector("svg")).not.toBeNull();
    }
  });

  it("expands a package from the keyboard and says so through aria-expanded", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(delivery([pkg()]));
    const user = userEvent.setup();

    renderPage();

    await waitFor(() => expect(screen.getByText("חבילה 1")).toBeInTheDocument());
    const toggle = screen.getByRole("button", { name: "חבילה 1" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    // Keyboard activation, not a click: the <tr> handler alone never sees this.
    toggle.focus();
    await user.keyboard("{Enter}");

    await waitFor(() => expect(toggle).toHaveAttribute("aria-expanded", "true"));
  });

  it("opens the package the dashboard linked to (DESIGN.md §4.4.4)", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(
      delivery([
        pkg({ id: "p1", label: 1, workflowStatus: "RECEIVED", verdict: "INTACT" }),
        pkg({ id: "p2", label: 2, workflowStatus: "RECEIVED", verdict: "OPENED" }),
      ])
    );

    render(
      <MemoryRouter initialEntries={["/deliveries/d1?package=2&from=dashboard"]}>
        <Routes>
          <Route path="/deliveries/:id" element={<DeliveryPackagesPage />} />
        </Routes>
      </MemoryRouter>
    );

    // Package 2's panel is open on arrival — the dashboard routes to evidence.
    await waitFor(() => expect(screen.getByText("תמונות לפני משלוח")).toBeInTheDocument());
    const panels = screen.getAllByText("תמונות לפני משלוח");
    expect(panels).toHaveLength(1);
    // Nothing resolved while the page was open, so nothing develops.
    expect(screen.getByRole("heading", { name: "תמונות בקבלה" }).closest("section")).not.toHaveClass(
      "is-developing"
    );
  });

  it("mounts both photo sets at one print size, even when the counts differ", async () => {
    // Four before, five after: on their own, those would lay out four across
    // and three across, so the same box would be photographed at two sizes in
    // the one view built for comparing them.
    const shots = (phase: "PRE_SHIP" | "POST_RECEIVE", count: number) =>
      Array.from({ length: count }, (_, i) => ({ id: `${phase}-${i}`, phase, sequence: i + 1 }));
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(
      delivery([
        pkg({
          workflowStatus: "RECEIVED",
          verdict: "INTACT",
          images: [...shots("PRE_SHIP", 4), ...shots("POST_RECEIVE", 5)],
        }),
      ])
    );

    render(
      <MemoryRouter initialEntries={["/deliveries/d1?package=1"]}>
        <Routes>
          <Route path="/deliveries/:id" element={<DeliveryPackagesPage />} />
        </Routes>
      </MemoryRouter>
    );

    const before = await screen.findByRole("heading", { name: "תמונות לפני משלוח" });
    const after = screen.getByRole("heading", { name: "תמונות בקבלה" });
    const columnsOf = (heading: HTMLElement) =>
      (heading.closest("section")!.querySelector(".photo-grid") as HTMLElement).style.getPropertyValue(
        "--photo-columns"
      );
    expect(columnsOf(before)).toBe(columnsOf(after));
    expect(columnsOf(before)).toBe("3");
  });

  it("sends Back where the visit came from", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(delivery([pkg()]));

    const { unmount } = render(
      <MemoryRouter initialEntries={["/deliveries/d1?from=dashboard"]}>
        <Routes>
          <Route path="/deliveries/:id" element={<DeliveryPackagesPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText("חזרה ללוח הבקרה")).toBeInTheDocument());
    expect(screen.getByRole("link", { name: /חזרה ללוח הבקרה/ })).toHaveAttribute("href", "/dashboard");
    unmount();

    // Without the marker it still belongs to the employee's own list.
    renderPage();
    await waitFor(() => expect(screen.getByText("חזרה למשלוחים")).toBeInTheDocument());
    expect(screen.getByRole("link", { name: /חזרה למשלוחים/ })).toHaveAttribute("href", "/deliveries");
  });

  it("opens the second panel when one deep link follows another", async () => {
    // Both URLs match /deliveries/:id, so React Router keeps the same component
    // instance across the navigation — a once-only guard leaves this closed.
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(
      delivery([pkg({ id: "p1", label: 1 }), pkg({ id: "p2", label: 2 })])
    );

    function Jump() {
      const navigate = useNavigate();
      return (
        <button type="button" onClick={() => navigate("/deliveries/d7?package=2")}>
          jump
        </button>
      );
    }

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/deliveries/d1?package=1"]}>
        <Jump />
        <Routes>
          <Route path="/deliveries/:id" element={<DeliveryPackagesPage />} />
        </Routes>
      </MemoryRouter>
    );

    // The panel row is the sibling of the row it belongs to, which is how this
    // asserts *which* package is open rather than that something is.
    const openPanelFollows = (label: string) => {
      const rows = within(screen.getByRole("table")).getAllByRole("row");
      const index = rows.findIndex((tableRow) => within(tableRow).queryByText(label));
      return index >= 0 && Boolean(rows[index + 1] && within(rows[index + 1]).queryByText("תמונות לפני משלוח"));
    };

    await waitFor(() => expect(openPanelFollows("חבילה 1")).toBe(true));

    await user.click(screen.getByRole("button", { name: "jump" }));

    await waitFor(() => expect(openPanelFollows("חבילה 2")).toBe(true));
  });

  it("ignores a package number the delivery does not have", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(delivery([pkg({ label: 1 })]));

    render(
      <MemoryRouter initialEntries={["/deliveries/d1?package=99"]}>
        <Routes>
          <Route path="/deliveries/:id" element={<DeliveryPackagesPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText("חבילה 1")).toBeInTheDocument());
    expect(screen.queryByText("תמונות לפני משלוח")).not.toBeInTheDocument();
  });
});

describe("manager verdict override (DESIGN.md §4.4.5)", () => {
  const reviewable = (overrides: Partial<apiClient.Package> = {}) =>
    pkg({ workflowStatus: "RECEIVED", verdict: "INCONCLUSIVE", verdictSource: "API", ...overrides });

  /** Opens package 1's panel and waits for the section this test cares about. */
  async function openPanel(user: ReturnType<typeof userEvent.setup>, expected: string | RegExp) {
    await waitFor(() => expect(screen.getByText("חבילה 1")).toBeInTheDocument());
    await user.click(screen.getByText("חבילה 1"));
    await waitFor(() => expect(screen.getByText(expected)).toBeInTheDocument());
  }

  it("resolves an inconclusive result in either direction", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(delivery([reviewable()]));
    const review = vi.spyOn(apiClient, "reviewPackage").mockResolvedValue(reviewable());
    const user = userEvent.setup();
    renderPage();

    await openPanel(user, "בדיקה ידנית");

    // Both outcomes are offered: the algorithm could not decide, so a physical
    // check has to be able to land either way.
    expect(screen.getByRole("button", { name: "אישור כתקינה" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "אישור כנפתחה" })).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "הערת בדיקה" }), "נבדק במחסן");
    await user.click(screen.getByRole("button", { name: "אישור כנפתחה" }));

    await waitFor(() => expect(review).toHaveBeenCalledWith("p1", "OPENED", "נבדק במחסן"));
  });

  it("will not submit without a note", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(delivery([reviewable()]));
    const review = vi.spyOn(apiClient, "reviewPackage");
    const user = userEvent.setup();
    renderPage();

    await openPanel(user, "בדיקה ידנית");

    // The note is the only record of what the physical check found.
    expect(screen.getByRole("button", { name: "אישור כתקינה" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "אישור כתקינה" }));
    expect(review).not.toHaveBeenCalled();

    await user.type(screen.getByRole("textbox", { name: "הערת בדיקה" }), "   ");
    expect(screen.getByRole("button", { name: "אישור כתקינה" })).toBeDisabled();
  });

  it("keeps the note on screen permanently once reviewed", async () => {
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(
      delivery([
        reviewable({
          verdict: "INTACT",
          verdictSource: "MANUAL",
          overrideNote: "הקרטון נבדק, אין סימני פתיחה",
          verdictOverriddenBy: "local-dev-user",
          overriddenAt: "2026-09-05T09:00:00.000Z",
        }),
      ])
    );
    const user = userEvent.setup();
    renderPage();

    await openPanel(user, /נבדק ידנית/);

    expect(screen.getByText("הקרטון נבדק, אין סימני פתיחה")).toBeInTheDocument();
    expect(screen.getByText(/נבדק ידנית/)).toBeInTheDocument();
    // Reviewed once and for all: the form is gone.
    expect(screen.queryByRole("button", { name: "אישור כתקינה" })).not.toBeInTheDocument();
  });

  it("offers nothing to override on a result that is already resolved", async () => {
    // INTACT is settled (§4.4.3) and the dashboard shows no review action for
    // it — a form here would flip it to OPENED through a path triage never
    // surfaces.
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(
      delivery([reviewable({ verdict: "INTACT" })])
    );
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => expect(screen.getByText("חבילה 1")).toBeInTheDocument());
    await user.click(screen.getByText("חבילה 1"));

    await waitFor(() => expect(screen.getByText("תמונות לפני משלוח")).toBeInTheDocument());
    expect(screen.queryByText("בדיקה ידנית")).not.toBeInTheDocument();
  });

  it("re-enables the buttons when the refetch after a review fails", async () => {
    vi.spyOn(apiClient, "getDelivery")
      .mockResolvedValueOnce(delivery([reviewable()]))
      .mockRejectedValue(new Error("network error"));
    vi.spyOn(apiClient, "reviewPackage").mockResolvedValue(reviewable());
    const user = userEvent.setup();
    renderPage();

    await openPanel(user, "בדיקה ידנית");
    await user.type(screen.getByRole("textbox", { name: "הערת בדיקה" }), "נבדק");
    await user.click(screen.getByRole("button", { name: "אישור כתקינה" }));

    // The review succeeded; only the reload failed. Leaving the panel stuck on
    // a disabled "שומר…" would need a full page reload to escape.
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "אישור כתקינה" })).toBeEnabled()
    );
  });

  it("offers nothing to override where there is no verdict", async () => {
    // A failed call: retrying is what this state offers, not a review.
    vi.spyOn(apiClient, "getDelivery").mockResolvedValue(
      delivery([pkg({ workflowStatus: "CHECK_FAILED", verdict: null })])
    );
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => expect(screen.getByText("חבילה 1")).toBeInTheDocument());
    await user.click(screen.getByText("חבילה 1"));

    await waitFor(() => expect(screen.getByText("תמונות לפני משלוח")).toBeInTheDocument());
    expect(screen.queryByText("בדיקה ידנית")).not.toBeInTheDocument();
  });
});
