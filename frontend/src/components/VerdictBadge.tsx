import { useGSAP } from "@gsap/react";
import { useRef } from "react";
import type { Package } from "../api/client";
import { verdictInfo } from "../lib/display";
import { revealVerdict } from "../lib/motion";

/**
 * A package's result cell on the Delivery Packages page (DESIGN.md §4.2):
 * the spinner while the tamper check runs, the verdict badge once it lands.
 *
 * The badge plays its arrival only when it replaces the spinner in front of
 * the user — a result that was already in when the page loaded is old news
 * and just sits there, and so does a manager's override.
 */
export function VerdictBadge({ pkg }: { pkg: Pick<Package, "workflowStatus" | "verdict"> }) {
  const badge = useRef<HTMLSpanElement>(null);
  const checking = pkg.workflowStatus === "CHECKING";
  const wasChecking = useRef(checking);

  useGSAP(
    () => {
      const justResolved = wasChecking.current && !checking;
      wasChecking.current = checking;
      if (!justResolved || !badge.current) return;
      const kind = pkg.workflowStatus === "CHECK_FAILED" ? "CHECK_FAILED" : pkg.verdict;
      if (kind) revealVerdict(badge.current, kind);
    },
    { dependencies: [checking] }
  );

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
  return (
    <span
      ref={badge}
      // inline-flex is also what lets the reveal's scale and shudder apply —
      // a transform does nothing to a plain inline box.
      className="inline-flex items-center px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
      style={{ color: info.color, background: info.bg }}
    >
      {info.text}
    </span>
  );
}
