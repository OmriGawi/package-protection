import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WelcomePage from "./WelcomePage";

/**
 * The 3D scene is replaced wholesale: jsdom has no WebGL, and what is under
 * test is the page's choice of whether to mount it, not three.js. The flag
 * lets one test make it throw the way a lost GPU context does.
 */
const scene = vi.hoisted(() => ({ fail: false }));
vi.mock("../components/welcome/HeroScene", () => ({
  default: function HeroSceneStub() {
    if (scene.fail) throw new Error("WebGL context lost");
    return <div data-testid="hero-scene" />;
  },
}));

let motionListeners: ((event: MediaQueryListEvent) => void)[] = [];

/** jsdom has no matchMedia; each test states what the OS asks for. */
function prefersReducedMotion(reduce: boolean) {
  motionListeners = [];
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("reduced-motion") ? reduce : false,
    media: query,
    addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (query.includes("reduced-motion")) motionListeners.push(listener);
    },
    removeEventListener: vi.fn(),
  }));
}

function webgl(available: boolean) {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => (available ? { getExtension: () => null } : null) as unknown as RenderingContext
  );
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/welcome"]}>
      <WelcomePage />
    </MemoryRouter>
  );
}

/** `hidden`: with motion allowed the stage is decorative and aria-hidden, the
 *  still picture included when it stands in for the scene. */
const still = () => screen.getByRole("img", { name: /איור: קרטון חתום/, hidden: true });

beforeEach(() => {
  vi.restoreAllMocks();
  scene.fail = false;
  // Leaving the page scrolls to the top, which jsdom does not implement.
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  // The reveal and the scene both lean on IntersectionObserver.
  window.IntersectionObserver = vi.fn().mockImplementation(function () {
    return { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() };
  }) as unknown as typeof IntersectionObserver;
});

afterEach(() => {
  // @ts-expect-error — restore jsdom's own absence of matchMedia.
  delete window.matchMedia;
});

describe("WelcomePage", () => {
  it("leads into both work screens", () => {
    prefersReducedMotion(true);
    renderPage();

    expect(screen.getByRole("heading", { level: 1, name: "נחתם בתמונה. נבדק בתמונה." })).toBeInTheDocument();
    // The header, the hero's pair and the closing role cards all route into the app.
    const deliveries = screen.getAllByRole("link", { name: /המשלוחים שלי/ });
    const dashboard = screen.getAllByRole("link", { name: /לוח (ה)?בקרה/ });
    expect(deliveries.length).toBeGreaterThanOrEqual(2);
    expect(dashboard.length).toBeGreaterThanOrEqual(2);
    for (const link of deliveries) expect(link).toHaveAttribute("href", "/deliveries");
    for (const link of dashboard) expect(link).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: "לוח הבקרה למנהלים" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: "כניסה למערכת" })).toHaveAttribute("href", "/deliveries");
  });

  it("opens the next screen at the top, not where the entry page was scrolled to", async () => {
    prefersReducedMotion(true);
    render(
      <MemoryRouter initialEntries={["/welcome"]}>
        <Routes>
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/dashboard" element={<h1>dashboard</h1>} />
        </Routes>
      </MemoryRouter>
    );
    vi.mocked(window.scrollTo).mockClear();

    const [roleCard] = screen.getAllByRole("link", { name: /לוח בקרה/ }).slice(-1);
    await userEvent.click(roleCard);

    expect(screen.getByRole("heading", { name: "dashboard" })).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("tells the flow in order, in the app's own words", () => {
    prefersReducedMotion(true);
    renderPage();

    const steps = within(screen.getByRole("list", { name: "איך זה עובד" })).getAllByRole("heading", { level: 2 });
    expect(steps.map((step) => step.textContent)).toEqual([
      "צילום ביציאה",
      "בדרך",
      "צילום בהגעה",
      "תוצאת בדיקה",
      "סקירת מנהל",
    ]);
    // The verdict badges are the same strings the work screens show.
    for (const verdict of ["תקינה", "נפתחה", "דורש בדיקה"]) {
      expect(screen.getAllByText(verdict).length).toBeGreaterThan(0);
    }
  });

  describe("with reduced motion", () => {
    it("shows the still picture and never mounts the 3D scene", async () => {
      prefersReducedMotion(true);
      const probe = vi.spyOn(HTMLCanvasElement.prototype, "getContext");
      renderPage();

      expect(still()).toBeInTheDocument();
      // Give a lazy import every chance to resolve before saying it did not.
      await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
      expect(screen.queryByTestId("hero-scene")).not.toBeInTheDocument();
      // Not even asked: the GPU probe is skipped when its answer is unused.
      expect(probe).not.toHaveBeenCalled();
    });

    it("leaves every step fully shown rather than dimming the ones not in view", () => {
      prefersReducedMotion(true);
      const { container } = renderPage();

      expect(container.querySelector(".welcome")).toHaveClass("is-still");
      expect(container.querySelectorAll(".welcome-step.is-active")).toHaveLength(0);
    });

    it("treats a browser that cannot be asked as asking for stillness", () => {
      // jsdom's real state: no matchMedia at all.
      renderPage();
      expect(still()).toBeInTheDocument();
    });

    it("goes still mid-visit when the OS setting is turned on", async () => {
      prefersReducedMotion(false);
      webgl(true);
      renderPage();
      expect(await screen.findByTestId("hero-scene")).toBeInTheDocument();

      act(() => {
        for (const listener of motionListeners) listener({ matches: true } as MediaQueryListEvent);
      });

      expect(screen.queryByTestId("hero-scene")).not.toBeInTheDocument();
      expect(still()).toBeInTheDocument();
    });
  });

  describe("with motion allowed", () => {
    it("mounts the 3D scene where WebGL is available", async () => {
      prefersReducedMotion(false);
      webgl(true);
      renderPage();

      expect(await screen.findByTestId("hero-scene")).toBeInTheDocument();
    });

    it("falls back to the still picture where WebGL is unavailable", async () => {
      prefersReducedMotion(false);
      webgl(false);
      renderPage();

      expect(still()).toBeInTheDocument();
      await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
      expect(screen.queryByTestId("hero-scene")).not.toBeInTheDocument();
    });

    it("falls back to the still picture when the scene itself fails", async () => {
      prefersReducedMotion(false);
      webgl(true);
      scene.fail = true;
      // React reports a caught render error to the console; that is expected here.
      vi.spyOn(console, "error").mockImplementation(() => {});
      renderPage();

      await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
      expect(still()).toBeInTheDocument();
      // The rest of the page is unaffected by the scene failing.
      expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    });
  });
});

describe("WelcomePage reveal", () => {
  it("holds the copy back until it scrolls into view, then shows it", () => {
    prefersReducedMotion(false);
    webgl(false);
    let reveal: IntersectionObserverCallback = () => {};
    window.IntersectionObserver = vi.fn().mockImplementation(function (callback: IntersectionObserverCallback) {
      reveal = callback;
      return { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() };
    }) as unknown as typeof IntersectionObserver;
    renderPage();

    const lead = screen.getByText(/מצלמים כל חבילה ביציאה ובהגעה/);
    expect(lead).toHaveAttribute("data-revealed", "false");

    act(() => reveal([{ isIntersecting: true, target: lead } as unknown as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(lead).toHaveAttribute("data-revealed", "true");
  });

  it("hides nothing with reduced motion", () => {
    prefersReducedMotion(true);
    const { container } = renderPage();
    expect(container.querySelectorAll("[data-revealed]")).toHaveLength(0);
  });
});
