import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { DISTANCE, DURATION, EASE, inlineSign, motionAllowed, staggerAmount } from "./motion";

gsap.registerPlugin(useGSAP);

/**
 * The page wrapper's arrival: a short fade while it slides in from the inline
 * end — from the left in this RTL app, from the right in a LTR one.
 *
 * Keyed on the pathname, not the whole location, so a filter chip or a page
 * of results (both search params) does not replay it under the user.
 *
 * Opacity and transform only, both cleared when it finishes: the content is
 * clickable and focusable on the first frame, and no inline transform is left
 * on an ancestor of anything `position: fixed`.
 */
export function usePageEnter(target: RefObject<HTMLElement | null>, pathname: string) {
  useGSAP(
    () => {
      const element = target.current;
      if (!element || !motionAllowed()) return;
      gsap.fromTo(
        element,
        { opacity: 0, x: inlineSign(element) * DISTANCE.page },
        {
          opacity: 1,
          x: 0,
          duration: DURATION.page,
          ease: EASE.out,
          clearProps: "opacity,transform",
          overwrite: true,
        }
      );
    },
    { dependencies: [pathname] }
  );
}

/**
 * Staggers a table's rows in the first time it has data, and never again.
 *
 * "First time" is the point: a filter chip, a search keystroke or a background
 * poll swaps the rows too, and replaying the entrance on each of those would
 * be motion on every click in a screen people work in all day. Reset only by
 * remounting — arriving on the page again.
 */
export function useStaggerInOnce(body: RefObject<HTMLElement | null>, ready: boolean) {
  const played = useRef(false);
  useGSAP(
    () => {
      if (!ready || played.current) return;
      played.current = true;
      const element = body.current;
      if (!element || !motionAllowed()) return;
      const rows = element.querySelectorAll(":scope > tr");
      if (rows.length === 0) return;
      gsap.fromTo(
        rows,
        { opacity: 0, y: DISTANCE.row },
        {
          opacity: 1,
          y: 0,
          duration: DURATION.base,
          ease: EASE.out,
          stagger: { amount: staggerAmount(rows.length) },
          clearProps: "opacity,transform",
        }
      );
    },
    { dependencies: [ready] }
  );
}

/** A plain fade-and-settle for something that has just been opened in place
 *  — the evidence panel under a package row. */
export function useFadeIn(target: RefObject<HTMLElement | null>) {
  useGSAP(() => {
    const element = target.current;
    if (!element || !motionAllowed()) return;
    gsap.fromTo(
      element,
      { opacity: 0, y: -DISTANCE.row },
      { opacity: 1, y: 0, duration: DURATION.base, ease: EASE.out, clearProps: "opacity,transform" }
    );
  });
}

/**
 * The number to show for a counter that counts up the first time it gets a
 * value, then simply follows it.
 *
 * Returns `target` itself whenever it is not mid-count, so with reduced motion
 * (or before any data) the very first render already shows the final number —
 * there is no frame where a manager sees a 0 that is not true. The count runs
 * once per mount: later changes snap, because they are corrections, not news.
 */
export function useCountUp(target: number | null): number | null {
  // Tagged with the target it is counting towards, so a frame left over from
  // a count that a new value interrupted is never shown against that value.
  const [frame, setFrame] = useState<{ of: number; value: number } | null>(null);
  const [started, setStarted] = useState(false);
  // The effect's copy of `started`: it must not re-run, and kill its own
  // tween, just because the tween reported that it began.
  const startedRef = useRef(false);

  const willCount = target !== null && target > 0 && !started && motionAllowed();

  // Layout, not passive, so the tween exists before the first paint of 0.
  useLayoutEffect(() => {
    if (target === null || target <= 0 || startedRef.current || !motionAllowed()) return;
    const proxy = { value: 0 };
    const tween = gsap.to(proxy, {
      value: target,
      duration: DURATION.count,
      ease: "power3.out",
      onStart: () => {
        startedRef.current = true;
        setStarted(true);
      },
      onUpdate: () => setFrame({ of: target, value: Math.round(proxy.value) }),
      onComplete: () => setFrame(null),
    });
    return () => {
      tween.kill();
    };
  }, [target]);

  if (target === null) return null;
  if (willCount) return 0;
  return frame && frame.of === target ? frame.value : target;
}
