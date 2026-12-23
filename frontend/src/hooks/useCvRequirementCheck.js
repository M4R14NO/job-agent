import { useEffect, useRef, useState } from "react";
import { checkCvRequirements } from "../api/llm";

function cvSource(value, path = "") {
  if (typeof value === "string") return value.trim() ? [`${path}: ${value}`] : [];
  if (Array.isArray(value)) return value.flatMap((item, index) => cvSource(item, `${path}[${index + 1}]`));
  if (value && typeof value === "object") {
    return Object.entries(value)
      .filter(([key]) => !["id", "profile_image", "icon", "icon_candidates"].includes(key))
      .flatMap(([key, item]) => cvSource(item, path ? `${path}.${key}` : key));
  }
  return [];
}

export default function useCvRequirementCheck({ cvData, jobDescription = "", model, lmTimeout, onPassageAccept }) {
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
  useEffect(() => () => { request.current += 1; }, []);

  const missing = [
    !jobDescription.trim() && "job description",
    !cvText.trim() && "CV content",
    !model && "AI model (check backend configuration)"
  ].filter(Boolean);
  const check = async () => {
    if (pending.current) return;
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
        setResult({ ...data, snapshot, version, cvText, jobDescription });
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
  const stale = Boolean(result && result.version !== source.current.version);
  const captureSource = () => ({ cvData, version: source.current.version, resultVersion: result?.version });
  const isCurrentSource = (captured) => Boolean(result) && !stale && captured.version === source.current.version
    && captured.resultVersion === result?.version;
  const acceptPassage = (captured, passage, text) => {
    if (!isCurrentSource(captured)) {
      setError("Source changed. Return to Job fit and check again before improving this passage.");
      return false;
    }
    if (!onPassageAccept) {
      setError("The passage editor is unavailable. Reopen this CV before accepting.");
      return false;
    }
    if (onPassageAccept(passage, text, captured.cvData) === false) {
      setError("The source passage changed. Return to Job fit and check again.");
      return false;
    }
    return true;
  };
  return {
    check, busy, error, missing, result, stale,
    captureSource, isCurrentSource, acceptPassage, sourceVersion: source.current.version
  };
}
