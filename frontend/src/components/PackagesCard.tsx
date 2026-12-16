import { useEffect, useState } from "react";
import type { DraftPackage } from "../api/client";
import { discardPhotosWarning } from "../lib/display";
import { nextPackageLabel } from "../lib/packageLabels";
import { usePhotoDraft } from "../lib/usePhotoDraft";
import { BoxMarker } from "./Badge";
import { ConfirmDialog } from "./ConfirmDialog";
import { PhotoDraftThumbs, PhotoDropzone } from "./PhotoPicker";

export type DraftState = "none" | "new" | "editing";

export function PackagesCard({
  enabled,
  packages,
  onChange,
  onDraftChange,
}: {
  enabled: boolean;
  packages: DraftPackage[];
  onChange: (packages: DraftPackage[]) => void;
  /** What is sitting in the upload area: "new" for photos belonging to no
   *  package yet, "editing" for a saved package reopened for changes, "none"
   *  when it is empty. The submit button needs this — without it, pressing
   *  Send drops unsaved work in silence. */
  onDraftChange?: (state: DraftState) => void;
}) {
  const draft = usePhotoDraft();
  const [editingId, setEditingId] = useState<string | null>(null);
  // The package waiting on an answer. A dialog answers later, so the click that
  // asked cannot simply continue — it parks its intent here.
  const [pendingEdit, setPendingEdit] = useState<DraftPackage | null>(null);

  const editingPackage = packages.find((p) => p.id === editingId) ?? null;

  // Editing loads a saved package's photos into this same draft area, so a
  // non-empty draft does not on its own mean something is unsaved.
  const draftState: DraftState =
    draft.photos.length === 0 ? "none" : editingId ? "editing" : "new";
  useEffect(() => {
    onDraftChange?.(draftState);
  }, [draftState, onDraftChange]);
  const currentLabel = editingPackage ? editingPackage.label : nextPackageLabel(packages);
  const canSavePackage = enabled && draft.hasEnough;

  function cancelEdit() {
    draft.clear();
    setEditingId(null);
  }

  function savePackage() {
    if (!canSavePackage) return;
    const photos = draft.valid.map((p) => p.file);

    if (editingPackage) {
      onChange(packages.map((p) => (p.id === editingPackage.id ? { ...p, photos } : p)));
    } else {
      onChange([
        ...packages,
        { id: `pkg-${Date.now()}-${Math.random().toString(36).slice(2)}`, label: currentLabel, photos },
      ]);
    }
    cancelEdit();
  }

  function editPackage(pkg: DraftPackage) {
    if (pkg.id === editingId) return;
    // Opening a package replaces whatever is in the upload area, so a mis-click
    // here would silently bin photos the employee just picked for the next box.
    if (draft.photos.length > 0) {
      setPendingEdit(pkg);
      return;
    }
    openForEdit(pkg);
  }

  function openForEdit(pkg: DraftPackage) {
    draft.replace(pkg.photos);
    setEditingId(pkg.id);
  }

  function removePackage(pkg: DraftPackage, event: React.MouseEvent) {
    event.stopPropagation();
    if (pkg.id === editingId) cancelEdit();
    onChange(packages.filter((p) => p.id !== pkg.id));
  }

  return (
    <section className="mount mount-pad" aria-labelledby="packages-title">
      {pendingEdit && (
        <ConfirmDialog
          {...discardPhotosWarning(
            draft.photos.length,
            "saved",
            `פתיחת חבילה ${pendingEdit.label}`,
            "תמחק"
          )}
          confirmLabel="מחיקת התמונות"
          onCancel={() => setPendingEdit(null)}
          onConfirm={() => {
            openForEdit(pendingEdit);
            setPendingEdit(null);
          }}
        />
      )}
      <div className="packages-head">
        <h2 id="packages-title" className="mount-title">
          חבילות
        </h2>
        <span className="packages-count">{packages.length} חבילות נוספו</span>
      </div>

      {!enabled && (
        <p className="hint packages-hint">
          אמתו את מספר האסמכתא כדי להתחיל להוסיף חבילות.
        </p>
      )}
      {enabled && packages.length > 0 && (
        <p className="hint packages-hint">
          לחצו על חבילה ברשימה כדי לערוך את התמונות שלה.
        </p>
      )}

      {packages.length > 0 && (
        <div className="draft-list">
          {packages.map((pkg) => {
            const isEditing = pkg.id === editingId;
            return (
              <div
                key={pkg.id}
                onClick={() => editPackage(pkg)}
                className={isEditing ? "draft-item is-editing" : "draft-item"}
              >
                <BoxMarker label={pkg.label} hidden />
                <div className="draft-item-text">
                  <div className="draft-item-name">
                    חבילה {pkg.label}
                    {isEditing ? " — בעריכה" : ""}
                  </div>
                  <div className="draft-item-meta">{pkg.photos.length} תמונות</div>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`מחיקת חבילה ${pkg.label}`}
                  onClick={(e) => removePackage(pkg, e)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 6h18" />
                    <path d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="next-box">
        <div className="next-box-id">
          {/* The number the employee copies onto the carton, at the size it
              will be written there. */}
          <BoxMarker label={currentLabel} large />
          <div>
            <div className="next-box-label">{editingPackage ? "עריכת חבילה מספר" : "חבילה מספר"}</div>
            {!editingPackage && <div className="next-box-hint">כתבו את המספר הזה על הקרטון</div>}
          </div>
        </div>
        {editingPackage && (
          <button type="button" onClick={cancelEdit} className="btn btn-quiet">
            ביטול עריכה
          </button>
        )}
      </div>

      <div className="field-label">תמונות — {draft.valid.length} מתוך 4+ מינימום</div>

      <PhotoDropzone disabled={!enabled} onPick={draft.add} />
      <PhotoDraftThumbs photos={draft.photos} onRemove={draft.remove} />

      <div className="actions-row actions-end">
        <button type="button" className="btn btn-ink" disabled={!canSavePackage} onClick={savePackage}>
          {editingPackage ? "עדכון חבילה" : "שמירת חבילה והוספת הבאה"}
        </button>
      </div>
    </section>
  );
}
