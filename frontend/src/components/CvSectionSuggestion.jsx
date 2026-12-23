import { useEffect, useId, useRef } from "react";
import { Sparkles } from "lucide-react";
import useCvSectionSuggestion from "../hooks/useCvSectionSuggestion";
import { invalidSkillText } from "../workflow/cvPassages";
import "./cv-section-suggestion.css";

export default function CvSectionSuggestion(props) {
  const id = useId();
  const {
    request, reject, accept, busy, error, review, stale, editing, setEditing, editedText, setEditedText
  } = useCvSectionSuggestion(props);
  const { placement, children } = props;
  const heading = useRef(null);
  useEffect(() => {
    if (review && placement) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView?.({ block: "start" });
    }
  }, [review, placement?.sourcePath]);
  const invalidSkill = invalidSkillText(placement, editing ? editedText : review?.suggestion || "");
  const unchanged = placement && review && (editing ? editedText : review.suggestion).trim() === review.original.trim();
  return (
    <section className="cv-section-suggestion" aria-label={`AI suggestion · ${props.section}`}>
      {children?.(Boolean(review))}
      {!review && (
        <button type="button" className="llm-action-button" onClick={request}
          disabled={busy || (!props.text.trim() && !props.experience?.trim()) || !props.model}>
          <Sparkles size={16} aria-hidden="true" />
          {busy ? "Requesting suggestion…" : error ? "Retry suggestion" : placement ? "Generate suggestion" : "Suggest wording"}
        </button>
      )}
      {!props.model && <p className="helper">An AI model is required. Check backend configuration.</p>}
      {busy && <p role="status">Only a suggestion is being requested. Your CV stays unchanged.</p>}
      {error && <p role="alert">{error}</p>}
      {review && (
        <div className="cv-suggestion-review">
          <strong ref={heading} tabIndex={-1}>AI suggestion · {props.section}</strong>
          <div className="cv-suggestion-comparison">
            <div><h4>{placement?.kind ? "New entry" : "Current"}</h4><p>{placement?.kind ? "Nothing will be replaced." : review.original}</p></div>
            <div>
              {editing ? (
                <>
                  <label htmlFor={id}>Suggested text</label>
                  <textarea id={id} value={editedText}
                    onChange={(event) => setEditedText(event.target.value)} autoFocus />
                </>
              ) : <><h4>Suggested</h4><p>{review.suggestion}</p></>}
            </div>
          </div>
          <details open><summary>Why this change</summary><p>{review.reason}</p></details>
          <p className="helper">Check the wording and facts. Only confirmed text changes this passage.
            Save and update the PDF using the regular workspace actions.</p>
          {stale && <p role="alert">Suggestion out of date. This passage changed. Reject or request a new suggestion.</p>}
          {invalidSkill && <p role="alert">Edit the suggestion to a single skill without commas or line breaks.</p>}
          {unchanged && <p role="status">No wording change. Edit the text or discard this suggestion.</p>}
          <fieldset className="cv-suggestion-actions" disabled={busy}>
            <button type="button" className="primary" onClick={accept}
              disabled={stale || invalidSkill || unchanged || (editing && !editedText.trim())}>
              {placement ? (placement.kind ? "Add to CV" : "Replace text") : editing ? "Confirm edited text" : "Accept"}
            </button>
            {!editing && <button type="button" className="secondary" onClick={() => setEditing(true)}
              disabled={stale}>Edit</button>}
            {placement && <>
              <button type="button" className="secondary" onClick={request}>Regenerate</button>
              <button type="button" className="secondary" onClick={reject}>Change placement</button>
            </>}
            <button type="button" className="secondary" onClick={() => { reject(); props.onReject?.(); }}>{placement ? "Discard" : "Reject"}</button>
            {stale && <button type="button" className="llm-action-button" onClick={request}>Retry suggestion</button>}
          </fieldset>
        </div>
      )}
      {busy && <button type="button" className="secondary" onClick={reject}>Cancel suggestion</button>}
    </section>
  );
}
