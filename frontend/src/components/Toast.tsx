import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { DISTANCE, DURATION, EASE, motionAllowed } from "../lib/motion";

const AUTO_DISMISS_MS = 9000;

type ToastProps = {
  title: string;
  detail?: string;
  onDismiss: () => void;
};

/** A floating confirmation, pinned to the top-left of the viewport.
 *
 * Physically left, not inline-start: this app is RTL, so its content begins at
 * the right edge and the message sits opposite it.
 *
 * role="status" rather than "alert": this reports something that succeeded, so
 * a screen reader should finish its current sentence before announcing it.
 *
 * Portalled to <body>, because it appears on the same frame the page wrapper
 * starts sliding in, and a transformed ancestor would carry a `position:
 * fixed` element along with it. */
export function Toast({ title, detail, onDismiss }: ToastProps) {
  // The countdown is armed once, on mount. Depending on `onDismiss` directly
  // would re-arm it on every parent render — and the caller passes an inline
  // arrow, so typing in the search box would keep the toast alive forever.
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  });

  const toast = useRef<HTMLDivElement>(null);
  // Drops in from the edge it is pinned to — the top, so the same in RTL.
  const { contextSafe } = useGSAP(() => {
    if (!motionAllowed()) return;
    gsap.fromTo(
      toast.current,
      { opacity: 0, y: -DISTANCE.toast },
      { opacity: 1, y: 0, duration: DURATION.base, ease: EASE.out, clearProps: "opacity,transform" }
    );
  });

  // The way out is quicker than the way in and only ever cosmetic: the toast
  // blocks nothing, so the extra beat before it unmounts costs nobody a click.
  const leave = contextSafe(() => {
    const element = toast.current;
    if (!element || !motionAllowed()) {
      dismiss.current();
      return;
    }
    gsap.to(element, {
      opacity: 0,
      y: -DISTANCE.toast / 2,
      duration: DURATION.fast,
      ease: EASE.in,
      overwrite: true,
      onComplete: () => dismiss.current(),
    });
  });

  useEffect(() => {
    const timer = setTimeout(leave, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
    // Armed once, as above; `leave` reads everything it needs through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      ref={toast}
      role="status"
      aria-live="polite"
      className="toast card flex items-start gap-3.5 px-5 py-4"
      style={{
        position: "fixed",
        // Physical top-left, not logical: in this RTL app the inline-start
        // edge is the right one, and this is meant to sit opposite the
        // content that starts there.
        top: 24,
        left: 24,
        zIndex: 50,
        maxWidth: 460,
        boxShadow: "var(--shadow-raised)",
      }}
    >
      <span
        className="inline-flex items-center justify-center rounded-full shrink-0"
        style={{ width: 28, height: 28, background: "var(--green-soft)", color: "var(--green)" }}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 6L9 17l-5-5" />
        </svg>
      </span>

      <div className="flex-1">
        <div className="text-[15px] font-semibold">{title}</div>
        {detail && (
          <div className="text-[12.5px] mt-1" style={{ color: "var(--text-secondary)" }}>
            {detail}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={leave}
        aria-label="סגירת ההודעה"
        className="shrink-0"
        style={{ color: "var(--text-secondary)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>
    </div>,
    document.body
  );
}
