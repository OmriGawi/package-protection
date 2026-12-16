/** The search box used by both list screens (DESIGN.md §4.3, §4.4).
 *
 * Extracted rather than copied: the magnifier is absolutely positioned over
 * padding the input has to reserve, so the icon and that padding have to stay
 * in step — two copies drift. Both live in `.search` in index.css. */
export function SearchField({
  value,
  onChange,
  label,
  placeholder = "חיפוש לפי מספר משלוח או מספר הזמנה",
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
}) {
  return (
    <div className="search">
      <input
        className="field"
        // Not type="search": Chrome and Safari draw their own clear button
        // inside the field, which lands on top of the magnifier.
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        autoComplete="off"
        data-lpignore="true"
        data-1p-ignore="true"
        data-bwignore="true"
        data-form-type="other"
      />
      <svg
        className="search-icon"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M21 21l-4.3-4.3" />
      </svg>
    </div>
  );
}
