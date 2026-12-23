import { Button } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { guidedPlacements } from "../workflow/cvPassages";
import CvSectionSuggestion from "./CvSectionSuggestion";

function Steps({ current }) {
  return <ol className="cv-guide-steps">
    {["Experience", "Placement", "Review"].map((name, index) =>
      <li key={name} aria-current={current === index + 1 ? "step" : undefined}>{index + 1} {name}</li>)}
  </ol>;
}

export default function CvRequirementGuide({
  item, result, cvData, back, skip, accept, documentId, model, lmTimeout, sourceVersion, outputLanguage
}) {
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [path, setPath] = useState("");
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: "nearest" });
  }, [placing]);
  const { placements, suggested } = guidedPlacements(cvData, result, item, notes);
  const target = placements.find((entry) => entry.sourcePath === path);
  const needsNotes = !target?.text.trim() && !notes.trim();
  const option = (entry) => <button type="button" key={entry.sourcePath}
    aria-pressed={target === entry} onClick={() => setPath(entry.sourcePath)}>
    <strong>{entry === suggested && "Suggested · "}{entry.kind ? "" : "Rewrite · "}{entry.label}</strong>
    <span>{entry.kind ? "Keep all existing entries" : entry.text || "Empty passage"}</span>
  </button>;
  const groups = [
    ["Work experience", placements.filter((entry) => entry.kind === "bullet")],
    ["Skills", placements.filter((entry) => entry.kind === "skill")],
    ["Summary", placements.filter((entry) => entry.path[0] === "summary")],
    ["Rewrite existing text", placements.filter((entry) => !entry.kind && entry.path[0] !== "summary")]
  ];
  const placement = (reviewing) => <>
    <Steps current={reviewing ? 3 : 2} />
    {!reviewing && <>
      {notes.trim() && <p>Your notes: {notes}</p>}
      <strong>Where should this appear?</strong>
      {!suggested && <p>Choose a location manually. No unique match was found.</p>}
      <div className="cv-guide-options">
        {suggested && option(suggested)}
        {groups.map(([label, entries]) => {
          const others = entries.filter((entry) => entry !== suggested);
          if (others.length < 2) return others.map(option);
          return <details key={label} open={others.includes(target)}>
            <summary>{label} ({others.length}) · {others.includes(target) ? "Selected" : "Choose"}</summary>
            {others.map(option)}
          </details>;
        })}
      </div>
      {!placements.length && <p role="alert">Add a summary or work experience in Content first.</p>}
      {target && <p>{target.label} · {target.kind ? "Adds a new entry" : "Replaces this text"} only after you confirm.</p>}
      {target && needsNotes && <p role="status">Add your own experience first to create new text.</p>}
      <Button variant="ghost" onClick={() => setPlacing(false)}>Back to experience</Button>
    </>}
  </>;
  return <>
    <h3 tabIndex={-1} ref={heading}>{item.requirement}</h3>
    <strong>Job requirement</strong><blockquote>{item.job_quote}</blockquote>
    {!placing ? <>
      <Steps current={1} />
      {item.cv_quote && <><strong>Evidence at last check</strong><blockquote>{item.cv_quote}</blockquote></>}
      <label>{item.cv_quote ? "What detail would strengthen this example? (optional)" : "What have you done?"}
        <textarea aria-label="Add your experience" rows={4} maxLength={20000} value={notes}
          placeholder="Describe your role, tools or results…" onChange={(event) => setNotes(event.target.value)} />
      </label>
      <p>Notes for the AI, not final CV text. Use only your own facts. Nothing changes until you confirm.</p>
      <Button colorPalette="blue" disabled={!item.cv_quote && !notes.trim()} onClick={() => {
        setPath(suggested?.sourcePath || "");
        setPlacing(true);
      }}>Find best placement</Button>
      <Button variant="ghost" onClick={skip}>{item.cv_quote ? "Skip" : "No experience · Skip"}</Button>
    </> : !target || needsNotes ? <>
      {placement(false)}
      <Button disabled>Generate suggestion</Button>
    </> : <CvSectionSuggestion documentId={`${documentId}/${path}`} placement={target} outputLanguage={outputLanguage}
      section={target.label.slice(0, 200)} text={target.text} model={model} lmTimeout={lmTimeout}
      requirement={item.requirement} jobQuote={item.job_quote} experience={notes.trim()}
      sourceVersion={sourceVersion} onReject={back} onAccept={(text) => accept(target, text.trim())}>
      {placement}
    </CvSectionSuggestion>}
  </>;
}
