import type { BadgeInfo } from "../lib/display";

/** A status: a dot and a tinted label, in the hue its meaning owns. */
export function StatusBadge({ info }: { info: BadgeInfo }) {
  return <span className={`badge tone-${info.tone}`}>{info.text}</span>;
}

/** A check in flight (DESIGN.md §4.2): a named state, not a bare spinner. */
export function CheckingBadge() {
  return (
    <span className="badge tone-blue is-busy">
      <span className="spinner" aria-hidden="true" />
      מבצע בדיקה…
    </span>
  );
}

/**
 * A box number as an evidence marker — the number the employee wrote on the
 * carton, the way it would be tagged in a photo. Yellow while something about
 * the package is still open; quiet once there is nothing left to decide.
 */
export function BoxMarker({
  label,
  quiet = false,
  large = false,
  hidden = false,
}: {
  label: number;
  quiet?: boolean;
  large?: boolean;
  /** For a marker beside text that already names the box ("חבילה 3"): the
   *  number would otherwise be read out twice. */
  hidden?: boolean;
}) {
  const classes = ["marker", quiet && "is-quiet", large && "marker-lg"].filter(Boolean).join(" ");
  return (
    <span className={classes} aria-hidden={hidden || undefined}>
      {label}
    </span>
  );
}
