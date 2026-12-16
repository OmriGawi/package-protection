import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  getDelivery,
  imageUrl,
  retryTamperCheck,
  type DeliveryDetail,
  type Package,
} from "../api/client";
import { BoxMarker, CheckingBadge, StatusBadge } from "../components/Badge";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ManagerReviewPanel } from "../components/ManagerReviewPanel";
import { ReceivePhotosPanel } from "../components/ReceivePhotosPanel";
import { BackArrow, RowChevron } from "../components/RowChevron";
import {
  DIRECTION_TEXT,
  WORKFLOW_TEXT,
  discardPhotosWarning,
  formatDate,
  isResolved,
  photoColumns,
  verdictInfo,
} from "../lib/display";
import { cameFromDashboard as openedFromDashboard } from "../lib/navigation";

/** `develop` marks a panel the page opened by itself because a check just
 *  resolved: its on-arrival photos develop in place as the verdict lands. */
type Expansion = { label: number; mode: "view" | "upload"; develop?: boolean } | null;

const POLL_INTERVAL_MS = 1000;

/**
 * One mounted photo. It reports when its pixels have arrived, because the
 * develop moment has to play on the photo, not on the empty mat before it: an
 * on-arrival photo comes over the network uncached, and an animation started
 * at insertion would be spent before the first pixel landed.
 */
function BoardPhoto({ image }: { image: Package["images"][number] }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <a className="thumb" href={imageUrl(image.id)} target="_blank" rel="noreferrer">
      <img
        src={imageUrl(image.id)}
        alt={`תמונה ${image.sequence}`}
        data-loaded={loaded || undefined}
        onLoad={() => setLoaded(true)}
      />
      <span className="thumb-seq" aria-hidden="true">
        {image.sequence}
      </span>
    </a>
  );
}

/**
 * One phase's photos, mounted as a board. The two boards sit side by side
 * without claiming that photo N of one matches photo N of the other: how the
 * tamper API pairs them is still open (DESIGN.md §9).
 *
 * `columns` comes from the panel, not from this board's own count: the two
 * sets are there to be compared, so a print must be the same size on both
 * boards even when one set has four photos and the other five.
 */
function PhotoBoard({
  title,
  images,
  empty,
  columns,
  developing = false,
}: {
  title: string;
  images: Package["images"];
  empty: string;
  columns: number;
  developing?: boolean;
}) {
  return (
    <section className={developing ? "board is-developing" : "board"}>
      <div className="board-head">
        {/* h2: the page's h1 is the delivery, and the package rows are table
            rows rather than headings, so a board is the next level down. */}
        <h2 className="board-title">{title}</h2>
        {images.length > 0 && <span className="board-meta tabular">{images.length} תמונות</span>}
      </div>
      {images.length > 0 ? (
        <div
          className="photo-grid"
          style={{ "--photo-columns": columns } as CSSProperties}
        >
          {images.map((image) => (
            <BoardPhoto key={image.id} image={image} />
          ))}
        </div>
      ) : (
        <div className="board-empty">{empty}</div>
      )}
      <div className="scale-bar" aria-hidden="true" />
    </section>
  );
}

export function DeliveryPackagesPage() {
  const { id } = useParams<{ id: string }>();
  // The dashboard links straight at one package's evidence (DESIGN.md §4.4.4).
  // Both live in the query string rather than history state so a refresh keeps
  // the panel open and Back still knows where it came from.
  const [params] = useSearchParams();
  const deepLinkedLabel = Number(params.get("package"));
  const cameFromDashboard = openedFromDashboard(params);

  const [delivery, setDelivery] = useState<DeliveryDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Expansion>(null);

  // A count, not a flag: the discard warning says how many photos are at stake.
  const [pickedCount, setPickedCount] = useState(0);
  const uploadDirty = pickedCount > 0;
  /** The package a confirmation is being asked about, if one is open. */
  const [pendingView, setPendingView] = useState<number | null>(null);
  const [retrying, setRetrying] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return null;
    const next = await getDelivery(id);
    setDelivery(next);
    setError(null);
    return next;
  }, [id]);

  useEffect(() => {
    load().catch(() => setError("טעינת המשלוח נכשלה"));
  }, [load]);

  // Opened once, after the delivery arrives — the panel cannot be opened on a
  // package that has not been fetched yet. Not re-applied afterwards, so
  // collapsing the panel does not immediately reopen it.
  // Keyed by the link itself, not a bare boolean: this component stays mounted
  // across /deliveries/d1?package=2 → /deliveries/d7?package=3, and a boolean
  // would leave the second panel closed.
  const appliedDeepLink = useRef<string | null>(null);
  useEffect(() => {
    const key = `${id}:${deepLinkedLabel}`;
    if (appliedDeepLink.current === key || !delivery) return;
    if (!Number.isInteger(deepLinkedLabel)) return;
    if (!delivery.packages.some((p) => p.label === deepLinkedLabel)) return;
    appliedDeepLink.current = key;
    setExpanded({ label: deepLinkedLabel, mode: "view" });
  }, [delivery, deepLinkedLabel, id]);

  const checkingLabels = delivery?.packages.filter((p) => p.workflowStatus === "CHECKING") ?? [];
  const isChecking = checkingLabels.length > 0;

  // The check runs server-side and its result arrives whenever it arrives, so
  // the page polls only while something is actually in flight.
  const previouslyChecking = useRef<number[]>([]);
  const uploadDirtyRef = useRef(uploadDirty);
  uploadDirtyRef.current = uploadDirty;

  useEffect(() => {
    if (!isChecking) return;
    const timer = setInterval(() => {
      load()
        .then((next) => {
          if (!next) return;
          // A package that just resolved opens on its photos, so the verdict
          // and the evidence behind it land together (DESIGN.md §4.2).
          const stillChecking = next.packages.filter((p) => p.workflowStatus === "CHECKING").map((p) => p.label);
          const justResolved = previouslyChecking.current.find((label) => !stillChecking.includes(label));
          // Never steal an upload panel that has photos picked in it — a
          // background event must not bin work the employee is mid-way through.
          if (justResolved !== undefined && !uploadDirtyRef.current) {
            setExpanded({ label: justResolved, mode: "view", develop: true });
          }
          previouslyChecking.current = stillChecking;
        })
        .catch(() => {
          /* a failed poll is not fatal — the next tick tries again */
        });
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isChecking, load]);

  useEffect(() => {
    previouslyChecking.current = checkingLabels.map((p) => p.label);
    // Only tracks which labels were mid-check at the time of the last render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delivery]);

  function toggleView(label: number) {
    // Clicking away from an upload panel with photos already picked would
    // discard them, so ask first — same guard as the pre-ship packages card.
    // The dialog answers later than the click, so the label waits here.
    if (expanded?.mode === "upload" && uploadDirty) {
      setPendingView(label);
      return;
    }
    openView(label);
  }

  function openView(label: number) {
    setExpanded((current) =>
      current?.label === label && current.mode === "view" ? null : { label, mode: "view" }
    );
  }

  async function retry(pkg: Package) {
    if (retrying) return;
    setRetrying(pkg.id);
    setError(null);
    try {
      await retryTamperCheck(pkg.id);
      await load();
    } catch {
      setError("הפעלת הבדיקה מחדש נכשלה");
    } finally {
      setRetrying(null);
    }
  }

  return (
    <>
      {pendingView !== null && (
        <ConfirmDialog
          {...discardPhotosWarning(pickedCount, "sent", `מעבר לחבילה ${pendingView}`, "ימחק")}
          confirmLabel="מחיקת התמונות"
          onCancel={() => setPendingView(null)}
          onConfirm={() => {
            openView(pendingView);
            setPendingView(null);
          }}
        />
      )}
      <Link to={cameFromDashboard ? "/dashboard" : "/deliveries"} className="back-link">
        <BackArrow />
        {cameFromDashboard ? "חזרה ללוח הבקרה" : "חזרה למשלוחים"}
      </Link>

      {error && (
        <p role="alert" className="alert tone-red page-alert">
          {error}
        </p>
      )}

      {delivery && (
        <>
          <div className="page-head">
            <div>
              {/* The internal number is the headline: it is what is written on
                  the boxes and what the employee knows the delivery by. The ERP
                  reference is Latin text inside an RTL line; dir="ltr" isolates
                  it, so "SHP-5125" keeps ERP order while the line around it
                  still starts at the right like every other line. */}
              <h1 className="page-title tabular">משלוח #{delivery.internalNumber}</h1>
              <p className="page-sub">
                <span dir="ltr" className="page-sub-ref">
                  {delivery.referenceNumber}
                </span>{" "}
                · {DIRECTION_TEXT[delivery.direction]} · נוצר ב-{formatDate(delivery.createdAt)}
              </p>
            </div>
          </div>

          <div className="mount table-mount">
            {/* The mount clips what overflows it, so without this the columns
                narrow out of reach instead of scrolling. */}
            <div className="table-scroll">
              <table className="data stack">
                <thead>
                  <tr>
                    {["חבילה", "סטטוס תהליך", "תוצאה"].map((heading) => (
                      <th key={heading} className="cell-head">
                        {heading}
                      </th>
                    ))}
                    {/* Action button, then the row chevron. Both headerless —
                        neither cell holds a column of data to name. */}
                    <th className="cell-head" />
                    <th className="cell-head" />
                  </tr>
                </thead>
                <tbody>
                  {delivery.packages.map((pkg) => {
                    const isExpanded = expanded?.label === pkg.label;
                    const preShip = pkg.images.filter((image) => image.phase === "PRE_SHIP");
                    const postReceive = pkg.images.filter((image) => image.phase === "POST_RECEIVE");
                    // One count for both boards, so a print is the same size on each.
                    const photoGridColumns = photoColumns(Math.max(preShip.length, postReceive.length));

                    return [
                      <tr key={pkg.id} className="row" onClick={() => toggleView(pkg.label)}>
                        {/* This row expands a panel rather than navigating, so
                            the control is a button and not a link. aria-expanded
                            is what tells a screen reader the panel below belongs
                            to it; the row's own onClick stays for the mouse. */}
                        <td className="cell cell-strong c-title">
                          <span className="cell-label">
                            <BoxMarker label={pkg.label} quiet={isResolved(pkg)} hidden />
                            <button
                              type="button"
                              className="row-link"
                              aria-expanded={isExpanded}
                              onClick={(event) => {
                                event.stopPropagation();
                                toggleView(pkg.label);
                              }}
                            >
                              חבילה {pkg.label}
                            </button>
                          </span>
                        </td>
                        <td className="cell cell-muted c-meta">{WORKFLOW_TEXT[pkg.workflowStatus]}</td>
                        <td className="cell c-status">
                          {pkg.workflowStatus === "CHECKING" ? (
                            <CheckingBadge />
                          ) : (
                            <StatusBadge info={verdictInfo(pkg)} />
                          )}
                        </td>
                        <td className="cell cell-end c-action">
                          {pkg.workflowStatus === "SHIPPED" && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={(event) => {
                                event.stopPropagation();
                                setExpanded({ label: pkg.label, mode: "upload" });
                              }}
                            >
                              העלאת תמונות קבלה
                            </button>
                          )}
                          {pkg.workflowStatus === "CHECK_FAILED" && (
                            <button
                              type="button"
                              className="btn btn-tone tone-purple btn-sm"
                              disabled={retrying === pkg.id}
                              onClick={(event) => {
                                event.stopPropagation();
                                retry(pkg);
                              }}
                            >
                              ניסיון חוזר
                            </button>
                          )}
                        </td>
                        <td className="cell cell-chevron c-hide">
                          <RowChevron />
                        </td>
                      </tr>,

                      isExpanded && (
                        <tr key={`${pkg.id}-panel`} onClick={(event) => event.stopPropagation()}>
                          <td colSpan={5} className="panel-cell">
                            <div className="evidence">
                              {expanded?.mode === "upload" ? (
                                <ReceivePhotosPanel
                                  packageId={pkg.id}
                                  label={pkg.label}
                                  onPickedCountChange={setPickedCount}
                                  onSubmitted={() => {
                                    setExpanded(null);
                                    load().catch(() => setError("טעינת המשלוח נכשלה"));
                                  }}
                                  onCancel={() => setExpanded(null)}
                                />
                              ) : (
                                <>
                                  <div className="boards">
                                    <PhotoBoard
                                      title="תמונות לפני משלוח"
                                      images={preShip}
                                      empty="אין תמונות"
                                      columns={photoGridColumns}
                                    />
                                    <PhotoBoard
                                      title="תמונות בקבלה"
                                      images={postReceive}
                                      empty="טרם הועלו תמונות קבלה"
                                      columns={photoGridColumns}
                                      developing={Boolean(expanded?.develop)}
                                    />
                                  </div>

                                  <ManagerReviewPanel
                                    pkg={pkg}
                                    onReviewed={() =>
                                      load().catch(() => setError("טעינת המשלוח נכשלה"))
                                    }
                                  />
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ),
                    ];
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}
