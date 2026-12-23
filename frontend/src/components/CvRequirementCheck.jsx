import { Button } from "@chakra-ui/react";
import { CheckCircle2, Circle, CircleDashed, ChevronDown, ListChecks } from "lucide-react";
import useCvRequirementCheck from "../hooks/useCvRequirementCheck";
import { useEffect, useRef, useState } from "react";
import { cvPassages, evidencePassage } from "../workflow/cvPassages";
import CvSectionSuggestion from "./CvSectionSuggestion";

const CATEGORIES = {
  supported: { label: "Supported", Icon: CheckCircle2 },
  weak: { label: "Weak evidence", Icon: CircleDashed },
  not_mentioned: { label: "Not mentioned", Icon: Circle }
};
const sourcePrefix = (source, offset) => Array.from(source).slice(0, offset).join("");
const lineNumber = (source, offset) => sourcePrefix(source, offset).split("\n").length;

export default function CvRequirementCheck({ documentId, cvData, jobDescription, model, lmTimeout, onPassageAccept }) {
  const { check, busy, error, missing, result, stale } = useCvRequirementCheck({
    cvData, jobDescription, model, lmTimeout
  });
  const [selection, setSelection] = useState(null);
  const [targetPath, setTargetPath] = useState("");
  const [experience, setExperience] = useState("");
  const returnTo = useRef(null);
  const targetHeading = useRef(null);
  useEffect(() => {
    if (!selection) return;
    targetHeading.current?.focus({ preventScroll: true });
    targetHeading.current?.scrollIntoView?.({ block: "nearest" });
  }, [selection]);
  const sourceKey = JSON.stringify([cvData, jobDescription]);
  const source = useRef({ key: sourceKey, version: 0 });
  if (source.current.key !== sourceKey) source.current = { key: sourceKey, version: source.current.version + 1 };
  const selectionStale = selection && (stale || selection.version !== source.current.version);
  const passages = cvPassages(cvData);
  const target = passages.find((passage) => passage.sourcePath === targetPath);
  const back = () => {
    setSelection(null);
    requestAnimationFrame(() => {
      const { details, scroller, scrollTop } = returnTo.current || {};
      if (!details?.isConnected) return;
      details.open = true;
      details.querySelector("summary").focus({ preventScroll: true });
      if (scroller) scroller.scrollTop = scrollTop;
    });
  };
  const open = (event, item) => {
    const details = event.currentTarget.closest("details");
    const scroller = details.closest('[role="tabpanel"]');
    returnTo.current = { details, scroller, scrollTop: scroller?.scrollTop };
    setTargetPath((!stale && evidencePassage(result, item, passages))?.sourcePath || "");
    setExperience("");
    setSelection({ item, snapshot: cvData, source: result.snapshot, version: source.current.version });
  };
  return <section aria-label="Job fit" className="cv-requirement-check">
    <h2><ListChecks size={18} aria-hidden="true" />Job fit</h2>
    <p>Evidence in this CV, not a score of your abilities. Missing evidence does not mean a missing skill.</p>
    <Button variant="outline" onClick={check} disabled={Boolean(selection) || busy || missing.length > 0}>
      {busy ? "Checking requirements..." : error || result?.complete === false ? "Retry requirement check" : "Check requirements"}
    </Button>
    {missing.length > 0 && <p role="status">Add {missing.join(" and ")} before checking requirements.</p>}
    {busy && <p role="status">Comparing requirements with the current CV. Your CV stays unchanged.</p>}
    {error && <p role="alert">{error}</p>}
    {stale && <p role="status" className="cv-requirement-stale">Result out of date. Job description or CV content changed. Check again; evidence below belongs to the previous source.</p>}
    {result && <>
      {result.complete === false && <p role="alert" className="cv-requirement-stale">
        <strong>Incomplete requirement check: {result.rejected_count} model {result.rejected_count === 1 ? "row" : "rows"} could not be verified.</strong>{" "}
        {result.warning} Valid requirements are shown below. Retry to check again.
      </p>}
      <p aria-live="polite">{Object.entries(CATEGORIES).map(([key, category]) =>
        `${result.requirements.filter((item) => item.status === key).length} ${category.label.toLowerCase()}`
      ).join(" · ")}</p>
      {selection && <section aria-label="Target passage" className="cv-requirement-target">
        <Button variant="ghost" onClick={back}>Back to Job fit</Button>
        <h3 tabIndex={-1} ref={targetHeading}>{selection.item.requirement} · {CATEGORIES[selection.item.status].label}</h3>
        <strong>Job requirement</strong><blockquote>{selection.item.job_quote}</blockquote>
        {selection.item.cv_quote && <><strong>CV evidence</strong><blockquote>{selection.item.cv_quote}</blockquote></>}
        <label>Choose section
          <select aria-label="Choose section" value={targetPath} onChange={(event) => setTargetPath(event.target.value)}>
            <option value="">Choose a target passage</option>
            {passages.map((passage) => <option key={passage.sourcePath} value={passage.sourcePath}>{passage.label}</option>)}
          </select>
        </label>
        {!selection.item.cv_quote && <label>Add your experience
          <p>No passage found. Describe your own relevant experience; we will not invent a skill.</p>
          <textarea aria-label="Add your experience" value={experience} onChange={(event) => setExperience(event.target.value)} rows={5} />
        </label>}
        {!target && <p role="status">No unique editable passage is linked. Choose a section manually.</p>}
        {selectionStale && <p role="alert">Source changed. Return to Job fit and check again before improving this passage.</p>}
        {target && <>
          <strong>{target.label} · Current passage</strong><p>{target.text || "Empty passage"}</p>
          {!selectionStale && ((!selection.item.cv_quote && !experience.trim()) ? <p role="status">Add your own experience before requesting a suggestion.</p> :
            <CvSectionSuggestion key={targetPath} documentId={`${documentId}/${targetPath}`} section={target.label}
              text={target.text} model={model} lmTimeout={lmTimeout}
              requirement={selection.item.requirement} jobQuote={selection.item.job_quote} experience={experience}
              sourceVersion={source.current.version}
              onReject={back} onAccept={(text) => {
                if (selectionStale || selection.source !== result.snapshot || JSON.stringify(selection.snapshot) !== JSON.stringify(cvData)) return false;
                if (onPassageAccept?.(target, text, selection.snapshot) === false) return false;
                back();
                return true;
              }} />)}
        </>}
      </section>}
      <ul aria-label="Requirements" className="cv-requirement-list" hidden={Boolean(selection)}>
        {result.requirements.map((item, index) => {
          const { label, Icon } = CATEGORIES[item.status];
          return <li key={index}>
            <details>
              <summary><Icon size={18} aria-hidden="true" />
                <span>{item.requirement}<small>{label}</small></span>
                <ChevronDown size={18} className="cv-job-chevron" aria-hidden="true" />
              </summary>
              <div className="cv-requirement-evidence">
                <strong>Job description · line {lineNumber(result.jobDescription, item.job_start)}</strong>
                <blockquote>{item.job_quote}</blockquote>
                {item.cv_quote ? <>
                  <strong>CV · line {lineNumber(result.cvText, item.cv_start)}</strong>
                  <blockquote>{item.cv_quote}</blockquote>
                  <p>{sourcePrefix(result.cvText, item.cv_start).split("\n").at(-1).split(":")[0]}</p>
                </> : <p>No passage found in this CV. This is not evidence of a missing ability.</p>}
                {onPassageAccept && <Button variant="outline" disabled={stale} onClick={(event) => open(event, item)}>
                  Review wording
                </Button>}
                <Button variant="ghost" onClick={(event) => {
                  const details = event.currentTarget.closest("details");
                  details.open = false;
                  details.querySelector("summary").focus();
                }}>Back to requirements</Button>
              </div>
            </details>
          </li>;
        })}
      </ul>
      <details className="cv-requirement-sources" hidden={Boolean(selection)}>
        <summary><span>Source text used for this check</span><ChevronDown size={18} aria-hidden="true" /></summary>
        <strong>Job description source</strong>
        <pre>{result.jobDescription}</pre>
        <strong>Current CV source</strong>
        <pre>{result.cvText}</pre>
      </details>
    </>}
  </section>;
}
