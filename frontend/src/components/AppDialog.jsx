import { useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export default function AppDialog({ title, eyebrow, onCancel, busy = false, className = "", children }) {
  const titleId = useId();
  const dialog = useRef(null);

  useLayoutEffect(() => {
    const node = dialog.current;
    node.showModal();
    node.querySelector("[data-initial-focus]")?.focus();
    return () => node.close();
  }, []);

  const dismiss = () => {
    if (!busy) onCancel();
  };
  const cancel = (event) => {
    event.preventDefault();
    event.stopPropagation();
    dismiss();
  };
  return createPortal(
    <dialog ref={dialog} className="modal" aria-labelledby={titleId} aria-busy={busy}
      onCancel={cancel}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) cancel(event);
      }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
      <div className={`modal-card ${className}`}>
        <header className="modal-header">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button type="button" className="icon-button" aria-label="Close dialog" disabled={busy} onClick={dismiss}>
            <X aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>,
    document.body
  );
}
