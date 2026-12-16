import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { listPackages, type PackageFilterKey, type PackagePage } from "../api/client";
import { BoxMarker, StatusBadge } from "../components/Badge";
import { RowChevron } from "../components/RowChevron";
import { SearchField } from "../components/SearchField";
import { TableSkeleton } from "../components/TableSkeleton";
import {
  DIRECTION_TEXT,
  PACKAGE_FILTERS,
  isResolved,
  verdictInfo,
  verdictSourceText,
  type Tone,
} from "../lib/display";

const SEARCH_DEBOUNCE_MS = 300;

// "ALL" is the chip for "no filter", not a value the API accepts — leaving it
// in would turn /dashboard?filter=ALL into a 400 and an error message, where an
// unrecognised filter is supposed to just show everything.
const FILTER_KEYS = PACKAGE_FILTERS.map((filter) => filter.key).filter(
  (key): key is PackageFilterKey => key !== "ALL"
);

function isFilterKey(value: string): value is PackageFilterKey {
  return FILTER_KEYS.includes(value as PackageFilterKey);
}

/** The five cards (DESIGN.md §4.4.1). Each one's swatch carries the same hue a
 *  verdict badge does, so "failed" is purple: an operational hiccup, not
 *  evidence of tampering. The total has no hue of its own. */
const CARDS = [
  { key: "total", label: "סה״כ חבילות", tone: null, filter: null },
  { key: "opened", label: "נפתחו", tone: "red", filter: "OPENED" },
  { key: "inconclusive", label: "דורשות בדיקה", tone: "amber", filter: "INCONCLUSIVE" },
  { key: "pending", label: "ממתינות", tone: "gray", filter: "PENDING" },
  { key: "checkFailed", label: "שגיאת בדיקה", tone: "purple", filter: "CHECK_FAILED" },
] as const satisfies readonly { key: string; label: string; tone: Tone | null; filter: PackageFilterKey | null }[];

const COLUMNS = ["חבילה", "מס' משלוח", "מס' הזמנה / תעודת משלוח", "כיוון", "תוצאה", "מקור"];

/**
 * The Inventory Manager's dashboard (DESIGN.md §4.4).
 *
 * Every package across every delivery, most urgent first. The row is a link to
 * the evidence, not a second photo viewer — clicking it deep-links into that
 * package's existing panel on the Delivery Packages page (§4.2).
 */
export function DashboardPage() {
  const navigate = useNavigate();
  // In the URL for the same reason as §4.3: a filtered view survives a refresh
  // and the back button steps through it.
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? "";
  const rawFilter = params.get("filter");
  const filter = rawFilter && isFilterKey(rawFilter) ? rawFilter : null;
  const rawPage = Number(params.get("page"));
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [searchInput, setSearchInput] = useState(search);
  const [result, setResult] = useState<PackagePage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (searchInput === search) return;
    const timer = setTimeout(() => {
      updateParams({ search: searchInput || null, page: null });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => setSearchInput(search), [search]);

  useEffect(() => {
    // Guarded against a slow earlier request resolving last and painting rows
    // for a filter the user has already moved off.
    let current = true;
    setError(null);
    listPackages({ search: search || undefined, filter: filter ?? undefined, page })
      .then((next) => {
        if (current) setResult(next);
      })
      .catch(() => {
        if (current) setError("טעינת החבילות נכשלה");
      });
    return () => {
      current = false;
    };
  }, [search, filter, page]);

  // Merged from a ref, not from `params`: the debounced search commit fires
  // from a closure created up to 300ms earlier and would otherwise drop a chip
  // clicked in the meantime.
  const paramsRef = useRef(params);
  paramsRef.current = params;

  function updateParams(changes: Record<string, string | null>) {
    const next = new URLSearchParams(paramsRef.current);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setParams(next);
  }

  // from=dashboard rides in the URL rather than history state so a refresh on
  // the evidence page still knows where Back should return to.
  function evidencePath(deliveryId: string, label: number) {
    return `/deliveries/${deliveryId}?package=${label}&from=dashboard`;
  }

  function openEvidence(deliveryId: string, label: number) {
    navigate(evidencePath(deliveryId, label));
  }

  const pageCount = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const offset = result ? (result.page - 1) * result.pageSize : 0;
  const hasRows = Boolean(result && result.items.length > 0);
  const rangeStart = hasRows ? offset + 1 : 0;
  const rangeEnd = hasRows && result ? offset + result.items.length : 0;

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">לוח בקרה</h1>
        <SearchField value={searchInput} onChange={setSearchInput} label="חיפוש חבילות" />
      </div>

      {/* Each card sets the filter it counts — a manager reading "12 opened"
          wants those twelve, and the card is where they are already looking.
          The counts themselves stay global (§4.4.1): they describe the
          operation, not the filtered page, so clicking one never changes the
          number on it. */}
      <div className="stats">
        {CARDS.map((card) => {
          const active = card.filter === null ? filter === null : filter === card.filter;
          return (
            <button
              key={card.key}
              type="button"
              // Same state the matching chip carries, read off the same URL
              // param, so the two rows cannot disagree about what is selected.
              aria-pressed={active}
              className={card.tone ? `stat tone-${card.tone}` : "stat"}
              onClick={() => updateParams({ filter: card.filter, page: null })}
            >
              <span className="stat-label">{card.label}</span>
              <span className="stat-num">{result ? result.stats[card.key] : "—"}</span>
            </button>
          );
        })}
      </div>

      <div className="toolbar">
        <div className="chips">
          {PACKAGE_FILTERS.map((chip) => {
            const active = chip.key === "ALL" ? filter === null : filter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                aria-pressed={active}
                className="chip"
                onClick={() =>
                  updateParams({ filter: chip.key === "ALL" ? null : chip.key, page: null })
                }
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtering and paging swap the rows underneath without moving focus, so
          nothing tells a screen reader that the table changed. Always in the
          DOM, because a live region created at the same moment its text appears
          is not announced. aria-live without role="status": the toast already
          owns that role, and two status nodes would be ambiguous. The wording
          is the count rather than the pager's range — what changed is how many
          rows there are. */}
      <p className="sr-only" aria-live="polite">
        {result ? `נמצאו ${result.total} חבילות` : ""}
      </p>

      <div className="mount table-mount">
        {error ? (
          <p role="alert" className="alert tone-red">
            {error}
          </p>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data stack">
                <thead>
                  <tr>
                    {COLUMNS.map((heading) => (
                      <th key={heading} className="cell-head">
                        {heading}
                      </th>
                    ))}
                    {/* Review action, then the row chevron — neither names a
                        column of data. */}
                    <th className="cell-head" />
                    <th className="cell-head" />
                  </tr>
                </thead>
                <tbody>
                  {/* Nothing has arrived yet: the empty states below all say
                      something specific, and every one of them would be a lie
                      while the first request is still in flight. */}
                  {!result && <TableSkeleton columns={8} />}
                  {result && result.items.length === 0 && (
                    <tr>
                      <td colSpan={8} className="empty-cell">
                        {result.total > 0 ? "אין חבילות בעמוד זה." : "לא נמצאו חבילות תואמות."}
                      </td>
                    </tr>
                  )}
                  {(result?.items ?? []).map((row) => {
                    const resolved = isResolved(row);
                    return (
                      <tr
                        key={row.packageId}
                        className={resolved ? "row is-resolved" : "row"}
                        onClick={() => openEvidence(row.deliveryId, row.label)}
                      >
                        {/* The box number leads, as the marker it is in the
                            photos; it steps back once nothing is left to
                            decide about the package. */}
                        <td className="cell c-lead">
                          <BoxMarker label={row.label} quiet={resolved} />
                        </td>
                        {/* Same pair as the deliveries table: the row click is
                            for the mouse, the link is what keyboard and screen
                            reader users actually reach. */}
                        <td className="cell cell-strong tabular c-title">
                          <Link
                            to={evidencePath(row.deliveryId, row.label)}
                            className="row-link"
                            onClick={(event) => event.stopPropagation()}
                          >
                            #{row.deliveryInternalNumber}
                          </Link>
                        </td>
                        <td className="cell cell-muted c-meta">
                          <span dir="ltr">{row.deliveryReference}</span>
                        </td>
                        <td className="cell cell-muted c-hide">{DIRECTION_TEXT[row.direction]}</td>
                        <td className="cell c-status">
                          <StatusBadge info={verdictInfo(row)} />
                          {/* A package that has burned several calls is a
                              different problem from one that failed once, and
                              nothing else in the row says so. Shown from the
                              second failure — the first is what the badge
                              already means — and only while the package is
                              still failing: the count outlives the failures, so
                              on a package that eventually came back INTACT it
                              would sit beside a green badge saying the
                              opposite. */}
                          {row.workflowStatus === "CHECK_FAILED" && row.failedAttempts > 1 && (
                            <span className="cell-note">{row.failedAttempts} ניסיונות</span>
                          )}
                        </td>
                        <td className="cell cell-muted c-hide">{verdictSourceText(row)}</td>
                        <td className="cell cell-end c-action">
                          {/* Only where a human can still change the verdict
                              (§4.4.4). Same destination as the row — the button
                              marks which rows are waiting on a decision. */}
                          {row.needsManagerReview && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={(event) => {
                                event.stopPropagation();
                                openEvidence(row.deliveryId, row.label);
                              }}
                            >
                              סקירה
                            </button>
                          )}
                        </td>
                        <td className="cell cell-chevron c-hide">
                          <RowChevron />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {result && result.total > 0 && (
              <div className="pager">
                <span className="tabular">
                  {hasRows ? `מציג ${rangeStart}–${rangeEnd} מתוך ${result.total}` : `0 מתוך ${result.total}`}
                </span>
                <div className="pager-controls">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => updateParams({ page: String(page - 1) })}
                  >
                    הקודם
                  </button>
                  <span className="pager-page tabular">
                    עמוד {page} מתוך {pageCount}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page >= pageCount}
                    onClick={() => updateParams({ page: String(page + 1) })}
                  >
                    הבא
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
