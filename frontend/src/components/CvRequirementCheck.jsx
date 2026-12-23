import { Button } from "@chakra-ui/react";
import { CheckCircle2, Circle, CircleDashed, ChevronDown, ListChecks } from "lucide-react";
import useCvRequirementCheck from "../hooks/useCvRequirementCheck";
import { useContext, useEffect, useRef, useState } from "react";
import { CvPassageStatus } from "./CvPassageContext";
import CvRequirementGuide from "./CvRequirementGuide";

const CATEGORIES = {
  supported: { label: "Supported", Icon: CheckCircle2 },
  weak: { label: "Weak evidence", Icon: CircleDashed },
  not_mentioned: { label: "Not mentioned", Icon: Circle }
};
const sourcePrefix = (source, offset) => Array.from(source).slice(0, offset).join("");
const lineNumber = (source, offset) => sourcePrefix(source, offset).split("\n").length;

export default function CvRequirementCheck({ documentId, cvData, jobDescription, model, lmTimeout, outputLanguage, onPassageAccept, onPassageUndo }) {
  const { check, busy, syncing, error, missing, result, stale, captureSource, isCurrentSource, acceptPassage, undo, sourceVersion, toggleSkip } = useCvRequirementCheck({
    cvData, jobDescription, model, lmTimeout, onPassageAccept, onPassageUndo
  });
  const [selection, setSelection] = useState(null);
  const status = useContext(CvPassageStatus);
  const list = useRef(null);
  const returnTo = useRef(null);
  const targetHeading = useRef(null);
  useEffect(() => {
    if (!selection) return;
    targetHeading.current?.focus({ preventScroll: true });
    targetHeading.current?.scrollIntoView?.({ block: "nearest" });
  }, [selection]);
  const opportunities = result?.requirements.filter((item) => item.status !== "supported") || [];
  const next = opportunities.find((item) => !result.edited.includes(item) && !result.skipped.includes(item));
  const edited = selection && result.edited.includes(selection.item);
  const highlight = edited && !stale && !syncing ? result.lastEdit.text : "";
  const setHighlight = status?.setHighlight;
  useEffect(() => {
    if (!highlight || !setHighlight) return;
    setHighlight(highlight);
    return () => setHighlight("");
  }, [highlight, setHighlight]);
  const selectionStale = selection && !edited && !isCurrentSource(selection.source);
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
  const open = (item) => {
    const details = list.current.querySelectorAll("details")[result.requirements.indexOf(item)];
    const scroller = details.closest('[role="tabpanel"]');
    returnTo.current = { details, scroller, scrollTop: scroller?.scrollTop };
    setSelection({ item, source: captureSource() });
  };
  if (!jobDescription.trim() && !result) return null;
  return <section aria-label="Job fit" className="cv-requirement-check" hidden={!jobDescription.trim()}>
    {!selection && <Button colorPalette="blue" onClick={check} disabled={busy || missing.length > 0}>
      <ListChecks size={16} aria-hidden="true" />
      {busy ? "Checking requirements..." : error || result?.complete === false ? "Retry requirement check" :
        result?.edited.length ? "Recheck requirements" : "Check requirements"}
    </Button>}
    {missing.length > 0 && <p role="status">Add {missing.join(" and ")} before checking requirements.</p>}
    {busy && <p role="status">{syncing ? "Updating the draft…" : "Comparing requirements with the current CV. Your CV stays unchanged."}</p>}
    {error && <p role="alert">{error}</p>}
    {stale && <p role="status" className="cv-requirement-stale">Result out of date. Job description or CV content changed. Check again; evidence below belongs to the previous source.</p>}
    {result && <>
      {!selection && <p>Evidence in this CV, not a score of your abilities. Missing evidence does not mean a missing skill.</p>}
      {result.complete === false && <p role="alert" className="cv-requirement-stale">
        <strong>Incomplete requirement check: {result.rejected_count} model {result.rejected_count === 1 ? "row" : "rows"} could not be verified.</strong>{" "}
        {result.warning} Valid requirements are shown below. Retry to check again.
      </p>}
      {!selection && <p aria-live="polite">Last check: {Object.entries(CATEGORIES).map(([key, category]) =>
        `${result.requirements.filter((item) => item.status === key).length} ${category.label.toLowerCase()}`
      ).join(" · ")}</p>}
      {(!selection || edited) && opportunities.length > 0 && <strong aria-live="polite">
        {result.edited.length} of {opportunities.length} edited · {result.skipped.length} skipped
      </strong>}
      {result.edited.length > 0 && (!selection || edited) && <p>Edits are not verified yet. Recheck to update the evidence.</p>}
      {selection && <section aria-label="Target passage" className="cv-requirement-target">
        <Button ref={targetHeading} variant="ghost" onClick={back}>Back to Job fit</Button>
        {selectionStale && <p role="alert">Source changed. Return to Job fit and check again before improving this passage.</p>}
        {edited ? <div className="cv-guide-done" role="status">
          <strong>{stale ? "Previous edit" : "Change confirmed"} · {result.lastEdit.passage.label}</strong>
          <blockquote>{result.lastEdit.text}</blockquote>
          {!syncing && status && <p>{status.saveLabel}
            {status.revision > 0 && ` · Last saved: version ${status.revision}`} · {status.previewLabel}</p>}
          {next && !stale && <Button colorPalette="blue" disabled={busy} onClick={() => open(next)}>Next requirement</Button>}
          <Button variant="outline" disabled={busy || missing.length > 0}
            onClick={() => { setSelection(null); check(); }}>Recheck requirements</Button>
          {onPassageUndo && !stale && <Button variant="ghost" disabled={busy}
            onClick={() => { if (undo()) back(); }}>Undo change</Button>}
        </div> : !selectionStale && <CvRequirementGuide item={selection.item} result={result} cvData={cvData}
          documentId={documentId} model={model} lmTimeout={lmTimeout} sourceVersion={sourceVersion} outputLanguage={outputLanguage}
          back={back} skip={() => { toggleSkip(selection.item); back(); }}
          accept={(target, text) => acceptPassage(selection.source, target, text, selection.item)} />}
      </section>}
      <ul ref={list} aria-label="Requirements" className="cv-requirement-list" hidden={Boolean(selection)}>
        {result.requirements.map((item, index) => {
          const { label, Icon } = CATEGORIES[item.status];
          const skipped = result.skipped.includes(item);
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
                <Button variant="ghost" onClick={(event) => {
                  const details = event.currentTarget.closest("details");
                  details.open = false;
                  details.querySelector("summary").focus();
                }}>Back to requirements</Button>
              </div>
            </details>
            {onPassageAccept && item.status !== "supported" && (result.edited.includes(item)
              ? <small>Edited · pending verification</small>
              : <div className="cv-fit-actions">
                {!skipped && <Button variant="outline" disabled={stale || busy} onClick={() => open(item)}>
                  {item.cv_quote ? "Improve wording" : "Add experience"}
                </Button>}
                <Button variant="ghost" disabled={stale || busy} onClick={() => toggleSkip(item)}>
                  {skipped ? "Undo skip" : "Skip"}
                </Button>
              </div>)}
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
