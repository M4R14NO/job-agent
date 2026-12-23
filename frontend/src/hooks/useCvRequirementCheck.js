import { useEffect, useRef, useState } from "react";
import { checkCvRequirements } from "../api/llm";
import { cvSource } from "../workflow/cvPassages";

const priority = { not_mentioned: 0, weak: 1, supported: 2 };

export default function useCvRequirementCheck({ cvData, jobDescription = "", model, lmTimeout, onPassageAccept, onPassageUndo }) {
  const cvText = cvSource(cvData).join("\n");
  const snapshot = JSON.stringify([jobDescription, cvData]);
  const source = useRef({ snapshot, version: 0 });
  if (source.current.snapshot !== snapshot) {
    source.current = { snapshot, version: source.current.version + 1 };
  }
  const request = useRef(0);
  const pending = useRef(false);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const syncing = Boolean(result && result.version > source.current.version);
  useEffect(() => () => { request.current += 1; }, []);

  const missing = [
    !jobDescription.trim() && "job description",
    !cvText.trim() && "CV content",
    !model && "AI model (check backend configuration)"
  ].filter(Boolean);
  const check = async () => {
    if (pending.current || syncing) return;
    if (missing.length) {
      setError(`Add ${missing.join(" and ")} before checking requirements.`);
      return;
    }
    pending.current = true;
    const attempt = ++request.current;
    setBusy(true);
    setError("");
    const version = source.current.version;
    try {
      const data = await checkCvRequirements({
        job_description: jobDescription, cv_text: cvText, model, lm_timeout: lmTimeout
      });
      if (attempt === request.current) {
        const requirements = [...data.requirements].sort((a, b) => priority[a.status] - priority[b.status]);
        setResult({ ...data, requirements, snapshot, version, cvText, jobDescription, edited: [], skipped: [] });
      }
    } catch (failure) {
      if (attempt === request.current) setError(failure.message || "Requirement check failed. Please retry.");
    } finally {
      if (attempt === request.current) {
        pending.current = false;
        setBusy(false);
      }
    }
  };
  const stale = Boolean(result && !syncing && (result.version !== source.current.version || result.snapshot !== snapshot));
  const captureSource = () => ({ cvData, version: source.current.version, resultVersion: result?.version });
  const isCurrentSource = (captured) => Boolean(result) && !stale && captured.version === source.current.version
    && captured.resultVersion === result?.version;
  const toggleSkip = (item) => setResult((previous) => ({
    ...previous, skipped: previous.skipped.includes(item)
      ? previous.skipped.filter((entry) => entry !== item) : [...previous.skipped, item]
  }));
  const acceptPassage = (captured, passage, text, item) => {
    if (!isCurrentSource(captured)) {
      setError("Source changed. Return to Job fit and check again before improving this passage.");
      return false;
    }
    if (!onPassageAccept) {
      setError("The passage editor is unavailable. Reopen this CV before accepting.");
      return false;
    }
    const next = onPassageAccept(passage, text, captured.cvData);
    if (next === false) {
      setError("The source passage changed. Return to Job fit and check again.");
      return false;
    }
    // Only the editor's exact next draft may continue this batch; evidence stays tied to cvText.
    const expected = next && typeof next === "object" ? JSON.stringify([jobDescription, next]) : snapshot;
    setResult({ ...result, edited: [...result.edited, item], lastEdit: { passage, text, previous: captured.cvData }, snapshot: expected,
      version: captured.version + Number(expected !== snapshot) });
    return true;
  };
  const undo = () => {
    if (!result?.lastEdit || syncing || busy || stale || !onPassageUndo?.(cvData, result.lastEdit.previous)) {
      setError("Cannot undo this edit. Check the current CV before continuing.");
      return false;
    }
    const previous = JSON.stringify([jobDescription, result.lastEdit.previous]);
    setResult({ ...result, lastEdit: null, edited: result.edited.slice(0, -1),
      snapshot: previous, version: result.version + Number(previous !== snapshot) });
    setError("");
    return true;
  };
  return {
    check, busy: busy || syncing, syncing, error, missing, result, stale, toggleSkip,
    captureSource, isCurrentSource, acceptPassage, undo, sourceVersion: source.current.version
  };
}
