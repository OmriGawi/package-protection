import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useNavigationType, type Location } from "react-router-dom";
import { fileIn, motionAllowed, pageIn, pageOut, pinIn } from "./motion";

/**
 * Which location the page area should render, and the wrapper to animate.
 *
 * A new pathname does not replace the page at once: the current one steps
 * aside for 220ms and the new one arrives in its place. A change that keeps
 * the pathname — a filter chip, a page of results, a search keystroke, all
 * search params — swaps straight through, so working a screen never replays
 * it. So does a replace — the `/` redirect — which has no page to step
 * aside. With motion off it is a plain pass-through.
 *
 * `leaving` is true for those 220ms; the caller makes the page that is
 * leaving inert, because it is a page the user has already acted to leave —
 * its submit button, re-enabled once the request that navigated away
 * resolved, must not file the same delivery twice. The header stays live, so
 * a second navigation during the exit simply becomes where it ends up.
 */
export function usePageTransition(
  location: Location,
  wrapper: RefObject<HTMLElement | null>
): { shown: Location; leaving: boolean } {
  const [shown, setShown] = useState(location);
  // Where the transition should end up when the exit finishes — the newest
  // location, which a second click during the exit may have changed.
  const latest = useRef(location);
  useLayoutEffect(() => {
    latest.current = location;
  });

  const navigation = useNavigationType();
  const leaving = location.pathname !== shown.pathname && navigation !== "REPLACE";
  // Adjusted during render rather than in an effect (React's pattern for
  // state derived from a changing prop): anything that is not a page change,
  // or any change while motion is off, is shown immediately.
  if (location !== shown && (!leaving || !motionAllowed())) setShown(location);
  const exiting = leaving && motionAllowed();

  const exit = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const element = wrapper.current;
    if (!exiting || exit.current || !element) return;
    const animation = pageOut(element);
    exit.current = animation;
    // Null only if motion was switched off between render and now; the new
    // page then shows on the next tick.
    const done = animation ? animation.finished : Promise.resolve();
    done.then(
      () => {
        exit.current = null;
        setShown(latest.current);
      },
      () => {
        exit.current = null;
      }
    );
    // The exit no longer applies — the user went back to the page that was
    // leaving — so it stops where it is rather than hiding that page.
    return () => animation?.cancel();
  }, [exiting, wrapper]);

  useLayoutEffect(() => {
    const element = wrapper.current;
    if (!element) return;
    // Drops the exit's held end state before the new page arrives.
    for (const animation of element.getAnimations?.() ?? []) animation.cancel();
    pageIn(element);
  }, [shown.pathname, wrapper]);

  return { shown: exiting ? shown : location, leaving: exiting };
}

/**
 * Files a table's rows in the first time it has data, and never again.
 *
 * "First time" is the point: a filter chip, a search keystroke or a background
 * poll swaps the rows too, and replaying the entrance on each of those would
 * be motion on every click in a screen people work in all day. Only rows that
 * are on screen take part — the rest are already where they belong when the
 * user scrolls to them.
 */
export function useFileInOnce(body: RefObject<HTMLElement | null>, ready: boolean) {
  const played = useRef(false);
  useLayoutEffect(() => {
    if (!ready || played.current) return;
    played.current = true;
    const element = body.current;
    if (!element || !motionAllowed()) return;
    const rows = Array.from(element.querySelectorAll(":scope > tr")).filter(
      (row) => row.getBoundingClientRect().top < window.innerHeight
    );
    fileIn(rows);
  }, [ready, body]);
}

/**
 * Pins newly added photos: every element under `grid` carrying a `data-pin`
 * id it has not seen before. Whatever is there on mount is already pinned.
 */
export function usePinNew(grid: RefObject<HTMLElement | null>, ids: string[]) {
  const seen = useRef<Set<string> | null>(null);
  const key = ids.join("|");
  useLayoutEffect(() => {
    const element = grid.current;
    const before = seen.current;
    seen.current = new Set(key ? key.split("|") : []);
    if (!element || before === null || !motionAllowed()) return;
    for (const child of Array.from(element.querySelectorAll<HTMLElement>("[data-pin]"))) {
      if (!before.has(child.dataset.pin ?? "")) pinIn(child);
    }
  }, [key, grid]);
}
