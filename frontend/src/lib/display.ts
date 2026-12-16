import type {
  DeliveryStatusKey,
  Direction,
  Package,
  PackageFilterKey,
  Verdict,
  WorkflowStatus,
} from "../api/client";

// Copy taken verbatim from ui/index.html's DIRECTION_TEXT / WORKFLOW_TEXT /
// VERDICT_INFO, mapped onto the schema's enum values.
export const DIRECTION_TEXT: Record<Direction, string> = {
  EXPORT: "ייצוא",
  IMPORT: "יבוא",
};

export const WORKFLOW_TEXT: Record<WorkflowStatus, string> = {
  // Not reachable yet — submitting goes straight to SHIPPED. Kept so the map
  // is total; revisit the copy if the state ever becomes user-visible.
  PRE_SHIP_UPLOADED: "תמונות שליחה הועלו",
  SHIPPED: "ממתינה לתמונות קבלה",
  CHECKING: "מבצע בדיקה…",
  RECEIVED: "התקבלה",
  CHECK_FAILED: "שגיאה בבדיקה",
};

/** A status hue from index.css. The class `tone-<name>` sets both the text
 *  color and its soft wash, so a badge never carries a color literal. */
export type Tone = "red" | "amber" | "purple" | "green" | "blue" | "gray";

export interface BadgeInfo {
  text: string;
  tone: Tone;
}

export const VERDICT_INFO: Record<Verdict | "PENDING", BadgeInfo> = {
  INTACT: { text: "תקינה", tone: "green" },
  OPENED: { text: "נפתחה", tone: "red" },
  INCONCLUSIVE: { text: "דורש בדיקה", tone: "amber" },
  PENDING: { text: "ממתין", tone: "gray" },
};

/** A package's result cell means the same thing everywhere it appears. */
export function verdictInfo(pkg: Pick<Package, "workflowStatus" | "verdict">): BadgeInfo {
  if (pkg.workflowStatus === "CHECK_FAILED") {
    return { text: "שגיאה בבדיקה", tone: "purple" };
  }
  return VERDICT_INFO[pkg.verdict ?? "PENDING"];
}

/**
 * How many photos a board puts on a row: at most four, and as few rows as
 * that allows, spread evenly — five photos sit three and two, not four and a
 * lone fifth. (Thirteen is the first count no width up to four can save.) Fewer than four (never the case for a set that passed the
 * minimum) still take a quarter each, so one photo is not blown up to the
 * board's whole width.
 */
export function photoColumns(count: number): number {
  if (count <= 4) return 4;
  return Math.ceil(count / Math.ceil(count / 4));
}

/** Nothing left to decide about this package: reviewed by a manager, or
 *  intact. The same rule the dashboard sorts resolved packages to the bottom by
 *  (DESIGN.md §4.4.3); here it only decides that the row steps back. */
export function isResolved(pkg: Pick<Package, "verdict" | "verdictSource">): boolean {
  return pkg.verdictSource === "MANUAL" || pkg.verdict === "INTACT";
}

/** DD.MM.YYYY, matching the mockup's fmtDate — rendered in the viewer's own timezone. */
export function formatDate(isoTimestamp: string): string {
  return new Date(isoTimestamp).toLocaleDateString("he-IL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * The one status a delivery row shows (DESIGN.md §4.3). Colors follow the
 * package-level meanings — including CHECK_FAILED as purple, not red, since a
 * failed call is an operational hiccup and not evidence of tampering.
 */
export const DELIVERY_STATUS_INFO: Record<DeliveryStatusKey, BadgeInfo> = {
  OPENED: { text: "חבילה נפתחה", tone: "red" },
  CHECK_FAILED: { text: "שגיאה בבדיקה", tone: "purple" },
  INCONCLUSIVE: { text: "דורש בדיקה", tone: "amber" },
  // Grey, not blue: waiting is the normal state of a delivery in transit, not a
  // signal. Blue is kept for a check that is running right now.
  AWAITING_RECEIPT: { text: "ממתין לתמונות קבלה", tone: "gray" },
  COMPLETE: { text: "הושלם", tone: "green" },
};

/** Chip order matches the priority ladder, worst first. */
export const STATUS_FILTERS: { key: DeliveryStatusKey | "ALL"; label: string }[] = [
  { key: "ALL", label: "הכל" },
  { key: "OPENED", label: DELIVERY_STATUS_INFO.OPENED.text },
  { key: "CHECK_FAILED", label: DELIVERY_STATUS_INFO.CHECK_FAILED.text },
  { key: "INCONCLUSIVE", label: DELIVERY_STATUS_INFO.INCONCLUSIVE.text },
  { key: "AWAITING_RECEIPT", label: DELIVERY_STATUS_INFO.AWAITING_RECEIPT.text },
  { key: "COMPLETE", label: DELIVERY_STATUS_INFO.COMPLETE.text },
];

/** The dashboard's chips (DESIGN.md §4.4.2). Same shape as §4.3's, deliberately
 *  — the pattern was already validated on the employee table, so the manager
 *  view reuses it rather than inventing a second one. These filter one package
 *  though, not a whole delivery, so the keys differ. */
export const PACKAGE_FILTERS: { key: PackageFilterKey | "ALL"; label: string }[] = [
  { key: "ALL", label: "הכל" },
  { key: "OPENED", label: VERDICT_INFO.OPENED.text },
  { key: "CHECK_FAILED", label: "שגיאה בבדיקה" },
  { key: "INCONCLUSIVE", label: VERDICT_INFO.INCONCLUSIVE.text },
  { key: "PENDING", label: VERDICT_INFO.PENDING.text },
  { key: "INTACT", label: VERDICT_INFO.INTACT.text },
];

/** Where a verdict came from (DESIGN.md §4.4). A failed call and a package with
 *  no verdict yet have no source to show — an em dash, not a guess. */
export function verdictSourceText(pkg: {
  workflowStatus: WorkflowStatus;
  verdict: Verdict | null;
  verdictSource: "API" | "MANUAL" | null;
}): string {
  if (pkg.workflowStatus === "CHECK_FAILED" || pkg.verdict === null) return "—";
  if (pkg.verdictSource === null) return "—";
  return pkg.verdictSource === "MANUAL" ? "ידני" : "אוטומטי";
}

/**
 * The discard warning's two lines, agreeing with how many photos are at stake.
 *
 * Hebrew has no "1 תמונות": one picked photo needs a singular noun, a singular
 * verb and אותה rather than אותן. The photos are on screen beside the dialog,
 * so the sentence does not count them — it says what is about to happen.
 *
 * Addressed to one person (שבחרת), matching how the rest of the app speaks.
 * Both upload panels warn about the same thing in the same shape, so the
 * agreement lives here rather than twice.
 */
export function discardPhotosWarning(
  count: number,
  /** "saved" on the pre-ship card, "sent" on the receive panel — the photos
   *  there are past saving and waiting to go to the tamper check. */
  stage: "saved" | "sent",
  /** What the click would do, e.g. "פתיחת חבילה 1" / "מעבר לחבילה 2". */
  action: string,
  /** Feminine agreement for that action: תמחק for פתיחה, ימחק for מעבר. */
  erases: "תמחק" | "ימחק"
): { title: string; detail: string } {
  const one = count === 1;
  const waiting = stage === "saved" ? (one ? "נשמרה" : "נשמרו") : one ? "נשלחה" : "נשלחו";

  return {
    title: one ? `התמונה שבחרת טרם ${waiting}` : `התמונות שבחרת טרם ${waiting}`,
    detail: one ? `${action} ${erases} אותה.` : `${action} ${erases} אותן.`,
  };
}
