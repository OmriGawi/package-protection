import { useEffect, useState } from "react";
import { submitPostReceivePhotos } from "../api/client";
import { usePhotoDraft } from "../lib/usePhotoDraft";
import { PhotoDraftThumbs, PhotoDropzone } from "./PhotoPicker";

/**
 * Receiving happens inline on the package you're already looking at, rather
 * than on a separate pick-a-delivery-then-pick-a-package screen — this is
 * necessarily the right package, since it's the row that was clicked
 * (DESIGN.md §4.2).
 */
export function ReceivePhotosPanel({
  packageId,
  label,
  onSubmitted,
  onCancel,
  onPickedCountChange,
}: {
  packageId: string;
  label: number;
  onSubmitted: () => void;
  onCancel: () => void;
  /** How many photos are picked but unsent, so nothing closes this panel from
   *  under them — and so the warning can say how many are at stake. */
  onPickedCountChange?: (count: number) => void;
}) {
  const draft = usePhotoDraft();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const picked = draft.photos.length;
  useEffect(() => {
    onPickedCountChange?.(picked);
    return () => onPickedCountChange?.(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  async function submit() {
    if (!draft.hasEnough || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await submitPostReceivePhotos(packageId, draft.valid.map((p) => p.file));
      draft.clear();
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "שליחת התמונות נכשלה, נסו שוב");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="upload-panel">
      <div className="upload-panel-title">
        תמונות קבלה לחבילה {label} — {draft.valid.length} מתוך 4+ מינימום
      </div>

      <PhotoDropzone onPick={draft.add} />
      <PhotoDraftThumbs photos={draft.photos} onRemove={draft.remove} />

      <div className="actions-row">
        <button type="button" className="btn btn-primary" disabled={!draft.hasEnough || submitting} onClick={submit}>
          {submitting ? "שולח…" : "שליחה לבדיקה"}
        </button>
        <button type="button" onClick={onCancel} className="btn btn-quiet">
          ביטול
        </button>
      </div>

      {error && (
        <p role="alert" className="hint tone-red form-error">
          {error}
        </p>
      )}
    </div>
  );
}
