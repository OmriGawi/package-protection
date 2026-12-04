import { useLayoutEffect, useRef, useState } from "react";
import type { Package, Verdict } from "../api/client";
import { VERDICT_INFO, verdictInfo } from "../lib/display";
import { DURATION, stampIn, strikeThrough } from "../lib/motion";

type Shown = Pick<Package, "workflowStatus" | "verdict" | "verdictSource">;

/** What just happened in front of the user, and therefore what to play. The
 *  id makes two of the same in a row (a retry that lands again) two events. */
type Moment = { kind: "landed" | "overridden"; id: number } | null;

/**
 * A package's result cell on the Delivery Packages page (DESIGN.md §4.2):
 * the spinner while the tamper check runs, then the verdict as an ink stamp.
 *
 * The stamp lands only when it replaces the spinner in front of the user — a
 * verdict that was already in when the page loaded is old news and is simply
 * there. When a manager overrides a verdict (§4.4.5) on this screen, a rule
 * is drawn through the old stamp and the new one lands beside it, so the
 * custody trail stays visible for as long as the page is open. A manager who
 * confirms the verdict replaces nothing, so the same stamp just lands again.
 *
 * CHECK_FAILED and a missing verdict are not verdicts, so they keep the
 * app's ordinary pill badge.
 */
export function VerdictBadge({ pkg }: { pkg: Shown }) {
  const checking = pkg.workflowStatus === "CHECKING";
  const stamped = !checking && pkg.workflowStatus !== "CHECK_FAILED" && pkg.verdict !== null;

  // What the previous render showed. Compared during render, React's pattern
  // for state that follows a changing prop, so the struck-through stamp is in
  // the very same commit as the new one rather than a frame later.
  const [seen, setSeen] = useState({ checking, verdict: pkg.verdict, source: pkg.verdictSource });
  const [superseded, setSuperseded] = useState<Verdict | null>(null);
  const [moment, setMoment] = useState<Moment>(null);
  if (seen.checking !== checking || seen.verdict !== pkg.verdict || seen.source !== pkg.verdictSource) {
    const nextId = (moment?.id ?? 0) + 1;
    const reviewed = seen.source === "API" && pkg.verdictSource === "MANUAL" && stamped;
    if (reviewed && seen.verdict && seen.verdict !== pkg.verdict) {
      setSuperseded(seen.verdict);
      setMoment({ kind: "overridden", id: nextId });
    } else if ((seen.checking || reviewed) && stamped) {
      setMoment({ kind: "landed", id: nextId });
    }
    setSeen({ checking, verdict: pkg.verdict, source: pkg.verdictSource });
  }

  const stamp = useRef<HTMLSpanElement>(null);
  const rule = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const element = stamp.current;
    if (!moment || !element) return;
    const row = element.closest("tr");

    function play() {
      if (moment?.kind === "overridden" && rule.current) {
        strikeThrough(rule.current);
        stampIn(element!, row, DURATION.strike);
      } else {
        stampIn(element!, row);
      }
    }

    // A stamp that lands while scrolled out of view lands when it comes into
    // view instead — the gesture is for someone to see.
    const rect = element.getBoundingClientRect();
    const onScreen = rect.bottom > 0 && rect.top < window.innerHeight;
    if (onScreen || typeof IntersectionObserver === "undefined") {
      play();
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      play();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [moment]);

  if (checking) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
        style={{ color: "var(--blue)", background: "var(--blue-soft)" }}
      >
        <span
          className="inline-block w-2.5 h-2.5 rounded-full"
          style={{ border: "2px solid var(--surface)", borderTopColor: "var(--blue)", animation: "spin .7s linear infinite" }}
        />
        מבצע בדיקה…
      </span>
    );
  }

  const info = verdictInfo(pkg);
  if (!stamped) {
    return (
      <span
        className="inline-flex items-center px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
        style={{ color: info.color, background: info.bg }}
      >
        {info.text}
      </span>
    );
  }

  return (
    <span className="stamp-trail">
      {superseded && (
        // <del> so the replaced verdict is announced as removed, not as a
        // second current result; the visible strike is the drawn rule.
        <del className="stamp is-void" style={{ color: VERDICT_INFO[superseded].color }}>
          {VERDICT_INFO[superseded].text}
          <span className="sr-only"> (הוחלף)</span>
          <span ref={rule} className="stamp-strike" aria-hidden="true" />
        </del>
      )}
      <span ref={stamp} className="stamp" style={{ color: info.color }}>
        {info.text}
      </span>
    </span>
  );
}
