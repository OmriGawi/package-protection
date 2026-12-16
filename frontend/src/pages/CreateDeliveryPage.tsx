import { useCallback, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createDelivery, type Direction, type DraftPackage } from "../api/client";
import { DeliveryDetailsCard } from "../components/DeliveryDetailsCard";
import { PackagesCard, type DraftState } from "../components/PackagesCard";
import { BackArrow } from "../components/RowChevron";
import { newSubmitKey } from "../lib/submitKey";

export function CreateDeliveryPage() {
  const navigate = useNavigate();
  const [direction, setDirection] = useState<Direction>("EXPORT");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [referenceValid, setReferenceValid] = useState(false);
  const [packages, setPackages] = useState<DraftPackage[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [draftState, setDraftState] = useState<DraftState>("none");

  // Work in the upload area is not part of `packages`, so sending now would
  // drop it without a word. Both cases block, but they are different mistakes
  // and get different instructions: an unsaved package needs saving, a package
  // being edited needs the edit finished or abandoned.
  const canSubmit = referenceValid && packages.length > 0 && !submitting && draftState === "none";

  // Stable, so PackagesCard's reporting effect doesn't re-run every render.
  const handleDraftChange = useCallback((next: DraftState) => setDraftState(next), []);

  // Minted once per submit *attempt* and deliberately kept across retries: a
  // slow upload can commit on the server and still fail on the way back, and
  // pressing שליחה again with a fresh key would file the same physical boxes
  // twice. Cleared only on success, when there is nothing left to retry.
  const idempotencyKey = useRef<string | null>(null);

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    setSubmitError(null);
    // Inside the try: anything that throws before it would skip the finally and
    // leave the button disabled for good, with nothing on screen to explain it.
    try {
      idempotencyKey.current ??= newSubmitKey();
      const created = await createDelivery(direction, referenceNumber, packages, idempotencyKey.current);
      idempotencyKey.current = null;
      // Handed over in history state rather than a query parameter: this is a
      // one-time confirmation, not part of the address of the list.
      navigate("/deliveries", {
        state: {
          created: {
            id: created.id,
            internalNumber: created.internalNumber,
            referenceNumber: created.referenceNumber,
            packageCount: created.packages.length,
          },
        },
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "השליחה נכשלה, נסו שוב");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Link to="/deliveries" className="back-link">
        <BackArrow />
        חזרה למשלוחים
      </Link>

      <div className="page-head">
        <div>
          <h1 className="page-title">משלוח חדש</h1>
          <p className="page-sub">מלאו את פרטי המשלוח והוסיפו את החבילות — הכל בעמוד אחד.</p>
        </div>
      </div>

      <div className="create-grid">
        <DeliveryDetailsCard
          direction={direction}
          referenceNumber={referenceNumber}
          onDirectionChange={setDirection}
          onReferenceNumberChange={setReferenceNumber}
          onValidityChange={setReferenceValid}
        />

        <div>
          <PackagesCard
            enabled={referenceValid}
            packages={packages}
            onChange={setPackages}
            onDraftChange={handleDraftChange}
          />

          <div className="submit-row">
            <button type="button" className="btn btn-primary" disabled={!canSubmit} onClick={handleSubmit}>
              {submitting ? "שולח…" : "שליחת המשלוח"}
            </button>
            {draftState !== "none" && (
              <p className="hint tone-amber">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 9v4" />
                  <path d="M12 17h.01" />
                  <path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
                </svg>
                {draftState === "editing"
                  ? "חבילה נמצאת בעריכה — שמרו את השינויים או בטלו את העריכה."
                  : "יש חבילה שטרם נשמרה — שמרו אותה או הסירו את התמונות."}
              </p>
            )}
            {submitError && (
              <p role="alert" className="hint tone-red">
                {submitError}
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
