import { useEffect, useRef } from "react";

const AUTO_DISMISS_MS = 9000;

type ToastProps = {
  title: string;
  detail?: string;
  onDismiss: () => void;
};

/** A floating confirmation, pinned to the bottom-left of the viewport.
 *
 * Physically left, not inline-start: this app is RTL, so its content begins at
 * the right edge and the message sits opposite it. The bottom rather than the
 * top, because the top-left corner is where the list's "משלוח חדש" sits.
 *
 * role="status" rather than "alert": this reports something that succeeded, so
 * a screen reader should finish its current sentence before announcing it. */
export function Toast({ title, detail, onDismiss }: ToastProps) {
  // The countdown is armed once, on mount. Depending on `onDismiss` directly
  // would re-arm it on every parent render — and the caller passes an inline
  // arrow, so typing in the search box would keep the toast alive forever.
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  });

  useEffect(() => {
    const timer = setTimeout(() => dismiss.current(), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div role="status" aria-live="polite" className="toast">
      <span className="toast-icon">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 6L9 17l-5-5" />
        </svg>
      </span>

      <div className="toast-body">
        <div className="toast-title">{title}</div>
        {detail && <div className="toast-detail">{detail}</div>}
      </div>

      <button type="button" onClick={onDismiss} aria-label="סגירת ההודעה" className="icon-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
