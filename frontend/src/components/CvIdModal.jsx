import AppDialog from "./AppDialog";

export default function CvIdModal({
  isOpen,
  title,
  helperText,
  inputLabel = "CV id",
  inputId = "cv-id-input",
  value,
  onChange,
  onCancel,
  onConfirm,
  error,
  isBusy = false,
  confirmLabel = "Save"
}) {
  if (!isOpen) return null;

  return (
    <AppDialog title={title} onCancel={onCancel} busy={isBusy}>
      <form className="dialog-form" onSubmit={(event) => {
        event.preventDefault();
        if (!isBusy && value?.trim()) onConfirm();
      }}>
        {helperText ? <p className="helper">{helperText}</p> : null}
        <div>
          <label htmlFor={inputId} className="label">{inputLabel}</label>
          <input
            id={inputId}
            data-initial-focus
            disabled={isBusy}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : undefined}
            type="text"
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
        {error ? <p className="error" role="alert" id={`${inputId}-error`}>{error}</p> : null}
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onCancel} disabled={isBusy}>
            Cancel
          </button>
          <button
            type="submit"
            className="primary"
            disabled={isBusy || !String(value || "").trim()}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </AppDialog>
  );
}
