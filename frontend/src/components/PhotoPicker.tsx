import { ALLOWED_TYPES, type DraftPhoto } from "../lib/usePhotoDraft";

export function PhotoDropzone({
  disabled = false,
  onPick,
}: {
  disabled?: boolean;
  onPick: (files: File[]) => void;
}) {
  return (
    <label className={`dropzone${disabled ? " is-disabled" : ""}`}>
      <input
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        multiple
        disabled={disabled}
        onChange={(event) => {
          onPick(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
        className="sr-only"
      />
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="dropzone-icon">
        <path d="M4 8.5A1.5 1.5 0 015.5 7h2l1.4-2h6.2L16.5 7h2A1.5 1.5 0 0120 8.5v9a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 17.5z" />
        <circle cx="12" cy="13" r="3.5" />
      </svg>
      <span className="dropzone-title">לחצו להעלאת תמונות</span>
      <span className="dropzone-sub">
        JPG או PNG — לפחות 4 תמונות של החבילה
      </span>
    </label>
  );
}

export function PhotoDraftThumbs({
  photos,
  onRemove,
}: {
  photos: DraftPhoto[];
  onRemove: (id: string) => void;
}) {
  if (photos.length === 0) return null;
  return (
    <div className="thumbs">
      {photos.map((photo, index) => (
        <div key={photo.id} className="thumb">
          {/* Named rather than decorative: these are the photos being submitted
              as evidence, and the saved ones on the delivery page are named the
              same way. */}
          <img src={photo.url} alt={`תמונה ${index + 1}`} />
          <span
            className={photo.valid ? "thumb-flag tone-green" : "thumb-flag tone-red"}
            title={photo.reason}
          >
            {photo.valid ? (
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            ) : (
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            )}
          </span>
          <button type="button" aria-label="הסרת תמונה" className="thumb-remove" onClick={() => onRemove(photo.id)}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
