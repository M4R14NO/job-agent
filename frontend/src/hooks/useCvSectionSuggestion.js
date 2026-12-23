import { useEffect, useRef, useState } from "react";
import { suggestCvSection } from "../api/llm";

export default function useCvSectionSuggestion({ documentId, section, text, model, lmTimeout, onAccept, requirement, jobQuote, experience, sourceVersion, outputLanguage }) {
  const current = useRef({ documentId, text, version: 0 });
  const context = JSON.stringify([requirement, jobQuote, experience, sourceVersion, outputLanguage]);
  if (current.current.documentId !== documentId || current.current.text !== text || current.current.context !== context) {
    current.current = { documentId, text, context, version: current.current.version + 1 };
  }
  const attempt = useRef(0);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editedText, setEditedText] = useState("");

  const reject = () => {
    attempt.current += 1;
    pending.current = false;
    setBusy(false);
    setReview(null);
    setEditing(false);
    setError("");
  };
  useEffect(() => {
    reject();
    return () => { attempt.current += 1; };
  }, [documentId]);

  const stale = Boolean(review && review.version !== current.current.version);
  const request = async () => {
    if (pending.current) return;
    if (!model || (!text.trim() && !experience?.trim())) {
      setError(!model ? "An AI model is required. Check backend configuration." : "Add section text first.");
      return;
    }
    const snapshot = { ...current.current };
    const id = ++attempt.current;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await suggestCvSection({ text, section, model, lm_timeout: lmTimeout,
        ...(requirement && review && !stale ? { previous_suggestion: review.suggestion } : {}),
        ...(requirement ? { requirement, job_quote: jobQuote, experience: experience || "", output_language: outputLanguage } : {}) });
      if (id !== attempt.current) return;
      if (snapshot.version !== current.current.version) {
        setError("The section changed while the suggestion was loading. Please retry.");
        return;
      }
      setReview({ ...result, original: text, version: snapshot.version });
      setEditing(false);
      setEditedText(result.suggestion);
    } catch (failure) {
      if (id === attempt.current) {
        setError(failure instanceof Error ? failure.message : "Section suggestion failed. Please retry.");
      }
    } finally {
      if (id === attempt.current) {
        pending.current = false;
        setBusy(false);
      }
    }
  };
  const accept = () => {
    const confirmed = editing ? editedText : review?.suggestion;
    if (!review || review.version !== current.current.version || !confirmed?.trim()) return;
    if (onAccept(confirmed) === false) {
      setError("The source passage changed. Return to Job fit and check again.");
      return;
    }
    reject();
  };
  return { request, reject, accept, busy, error, review, stale, editing, setEditing, editedText, setEditedText };
}
