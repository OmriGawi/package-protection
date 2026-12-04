import { useEffect, type RefObject } from "react";

/**
 * The entry page's one reveal, taken from the measured reference (DESIGN.md
 * §4.5): rise and fade in over a second on outQuart, 100ms apart. Long enough
 * and far enough to be seen; there is only this one, so it never competes
 * with itself.
 */
export const REVEAL = {
  duration: 1000,
  stagger: 100,
  distance: 100,
  easing: "cubic-bezier(0.25, 1, 0.5, 1)",
} as const;

/**
 * Reveals every `[data-reveal]` element inside `root` as it scrolls into view.
 * Elements that enter together (the hero on load, a step's title and body)
 * stagger in document order.
 *
 * Nothing is hidden until this runs: an element is only marked
 * `data-revealed="false"` (which the stylesheet hides) once an observer is
 * watching it, so the page reads complete without script, and `still` leaves
 * everything exactly as rendered.
 */
export function useReveal(root: RefObject<HTMLElement | null>, still: boolean): void {
  useEffect(() => {
    const scope = root.current;
    if (still || !scope || typeof IntersectionObserver === "undefined") return;

    const targets = Array.from(scope.querySelectorAll<HTMLElement>("[data-reveal]"));
    const running: Animation[] = [];

    const observer = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const element = entry.target as HTMLElement;
          observer.unobserve(element);
          element.dataset.revealed = "true";
          const distance = Number(element.dataset.reveal) || REVEAL.distance;
          // `backwards` holds the first frame through the stagger delay, so
          // nothing flashes in at full opacity before its turn.
          const animation = element.animate?.(
            [
              { opacity: 0, transform: `translateY(${distance}px)` },
              { opacity: 1, transform: "none" },
            ],
            { duration: REVEAL.duration, delay: order * REVEAL.stagger, easing: REVEAL.easing, fill: "backwards" }
          );
          if (animation) running.push(animation);
          order += 1;
        }
      },
      { threshold: 0.1 }
    );

    for (const element of targets) {
      element.dataset.revealed = "false";
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
      for (const animation of running) animation.cancel();
      for (const element of targets) delete element.dataset.revealed;
    };
  }, [root, still]);
}
