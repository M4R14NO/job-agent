import { useContext, useId, useRef, useState } from "react";
import { Button } from "@chakra-ui/react";
import { BriefcaseBusiness, CalendarDays, ChevronDown, FileText, FolderOpen, Pencil, Plus, Settings2, Sparkles } from "lucide-react";
import { buildNextVersionedProfileId } from "../workflow/profiles/profileIdUtils";
import CvRequirementCheck from "./CvRequirementCheck";
import CvCoverLetter from "./CvCoverLetter";
import CvPassageContext from "./CvPassageContext";
import { APPLICATION_STATUSES as STATUSES } from "../workflow/profiles/applications";

const jobFields = ["job_title", "company", "job_description", "job_url"];
const hasJob = (job) => jobFields.some((key) => job[key]?.trim());
const disclosureTitle = (Icon, title) => <summary>
  <Icon size={16} aria-hidden="true" /><span>{title}</span>
  <ChevronDown size={16} className="cv-job-chevron" aria-hidden="true" />
</summary>;

function TargetJob({ context, profiles, change }) {
  const [mode, setMode] = useState("");
  const trigger = useRef(null);
  const savedTrigger = useRef(null);
  const savedJobs = mode === "saved" ? profiles.filter((job, index) => hasJob(job) &&
    profiles.findIndex((other) => jobFields.every((key) => other[key] === job[key])) === index) : [];
  const close = () => {
    setMode("");
    requestAnimationFrame(() => {
      const target = mode === "saved" && savedTrigger.current ? savedTrigger.current : trigger.current;
      target?.focus();
    });
  };
  const field = (key, label, type = "text") => <label>
    {label}
    <input type={type} aria-label={label} value={context[key] || ""}
      onChange={(event) => change({ [key]: event.target.value })} />
  </label>;
  return <section aria-label="Target job">
    {mode === "edit" ? <>
      <h2><BriefcaseBusiness size={16}/>Job details</h2>
      <label>Job description
        <textarea autoFocus aria-label="Job description" rows={8} value={context.job_description || ""}
          onChange={(event) => change({ job_description: event.target.value })} />
      </label>
      {field("job_title", "Job title")}
      {field("company", "Company")}
      {field("job_url", "Job URL", "url")}
      <p>Edits stay in this CV and follow its save settings. Closing does not save or discard them.</p>
      <Button variant="outline" onClick={close}>Close editor</Button>
    </> : mode === "saved" ? <>
      {savedJobs.length ? <label>Saved job
        <select autoFocus aria-label="Saved job" defaultValue="" onChange={(event) => {
          const job = savedJobs.find((profile) => profile.profile_id === event.target.value);
          if (!job) return;
          change(Object.fromEntries(jobFields.map((key) => [key, job[key] || ""])));
          close();
        }}>
          <option value="">Select a saved job</option>
          {savedJobs.map((job) => <option key={job.profile_id} value={job.profile_id}>
            {[job.job_title, job.company, job.job_url || job.job_description?.slice(0, 60)].filter(Boolean).join(" · ")}
          </option>)}
        </select>
        <p>Selection updates this CV only. Save the CV to keep the job.</p>
      </label> : <p role="status">No saved jobs available. Add a job description instead.</p>}
      <Button autoFocus={!savedJobs.length} variant="ghost" onClick={close}>Back</Button>
    </> : hasJob(context) ? <>
      <div className="cv-target-job-summary">
        <div><h2><BriefcaseBusiness size={16}/>{context.job_title?.trim() || "Untitled job"}</h2>
        <p>{context.company || "Company not set"} · {STATUSES.find(([value]) => value === context.application_status)?.[1] || "Not set"}
          {context.application_date ? ` · ${context.application_date}` : ""}</p></div>
        <Button ref={trigger} variant="ghost" onClick={() => setMode("edit")}><Pencil size={16}/>Edit</Button>
      </div>
      {(context.job_description?.trim() || context.job_url?.trim()) && <details>
        {disclosureTitle(FileText, "Job details")}
        {context.job_url && <p>{context.job_url}</p>}
        {context.job_description && <p style={{ whiteSpace: "pre-wrap" }}>{context.job_description}</p>}
      </details>}
    </> : <div className="cv-job-actions">
      <h2><BriefcaseBusiness size={16}/>Which job is this CV for?</h2>
      <p>Link a job to check the fit, tailor your CV and draft a cover letter.</p>
      <Button ref={trigger} colorPalette="blue" onClick={() => setMode("edit")}><Plus size={16}/>Add job description</Button>
      <Button ref={savedTrigger} variant="outline" onClick={() => setMode("saved")}><FolderOpen size={16}/>Select a saved job</Button>
    </div>}
  </section>;
}

export default function CvJobAiPanel({
  profileId, cvData, outputLanguage, profiles = [], applicationContext: context = {}, onApplicationContextChange,
  resumeText = "", onResumeTextChange, selectedModel, lmTimeout, onLmTimeoutChange,
  saveState, onCreateTailoredCopy, onAdapt, adaptationDisabled, busy, error, onPassageAccept
}) {
  const passageEditor = useContext(CvPassageContext);
  const id = useId();
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyName, setCopyName] = useState("");
  const copyExists = copyName.trim() === profileId || profiles.some((profile) => profile.profile_id === copyName.trim());
  const change = (fields) => onApplicationContextChange?.((previous) => ({ ...previous, ...fields }));
  const described = Boolean(context.job_description?.trim());
  const showSteps = hasJob(context) || Boolean(onAdapt);
  const copyDisabled = busy || saveState?.hasChanges || !resumeText.trim() || !selectedModel || !onCreateTailoredCopy;
  return <div className="cv-workspace-job-ai">
    <TargetJob key={profileId} context={context} profiles={profiles} change={change}/>
    <section aria-label="Next steps" hidden={!showSteps}>
      <h2>Next steps</h2>
      <CvRequirementCheck key={profileId} documentId={profileId} cvData={cvData} jobDescription={context.job_description || ""}
        onPassageUndo={!onPassageAccept && passageEditor ? (...args) => passageEditor.current?.undo(...args) ?? false : undefined}
        onPassageAccept={onPassageAccept || (passageEditor ? (...args) => passageEditor.current?.accept(...args) ?? false : undefined)}
        model={selectedModel} lmTimeout={lmTimeout} outputLanguage={outputLanguage} />
      {!described && showSteps && <p>Add a job description to check job fit and open the cover letter.</p>}
      <div className="cv-job-tools">
        {onAdapt ? <Button variant="outline" disabled={busy || adaptationDisabled} onClick={onAdapt}><Sparkles size={16}/>Adapt CV to new job</Button>
        : <Button variant="outline" disabled={copyDisabled} onClick={() => {
          setCopyName(buildNextVersionedProfileId({ profileId, existingIds: profiles.map((profile) => profile.profile_id) }));
          setCopyOpen(true);
        }}><Sparkles size={16}/>Create tailored copy</Button>}
        {described && <CvCoverLetter profileId={profileId} cvData={cvData} job={context} outputLanguage={outputLanguage}
          model={selectedModel} lmTimeout={lmTimeout} />}
      </div>
      {!onAdapt && <p>{saveState?.hasChanges ? "Save changes before creating a tailored copy." : "Creating a tailored copy leaves this CV unchanged."}</p>}
      {!resumeText.trim() && <p>Add original CV text to tailor this CV.</p>}
      {!described && !selectedModel && <p>AI model unavailable. Check backend configuration.</p>}
      {busy && saveState?.status !== "saving" && <p role="status">Tailoring CV...</p>}
      {copyOpen && <form aria-labelledby={`${id}-copy-title`} onSubmit={(event) => {
        event.preventDefault();
        if (copyDisabled || copyExists || !copyName.trim()) return;
        setCopyOpen(false);
        onCreateTailoredCopy({ targetProfileId: copyName.trim(), allowOverwrite: false });
      }}>
        <h3 id={`${id}-copy-title`}>Create tailored copy</h3>
        <label>New CV name<input autoFocus aria-label="New CV name" required pattern="[a-z0-9]+(-[a-z0-9]+)*"
          value={copyName} onChange={(event) => setCopyName(event.target.value)} /></label>
        {copyExists && <p role="alert">Choose a new name. Existing CVs cannot be overwritten here.</p>}
        <Button variant="ghost" onClick={() => setCopyOpen(false)}>Cancel</Button>
        <Button type="submit" colorPalette="blue" disabled={copyDisabled || copyExists || !copyName.trim()}>Create copy</Button>
      </form>}
    </section>
    {error && <p role="alert">{error}</p>}
    <details>
      {disclosureTitle(CalendarDays, "Application details")}
      <label>Application date<input type="date" value={context.application_date || ""}
        onChange={(event) => change({ application_date: event.target.value })}/></label>
      <label>Application status
        <select aria-label="Application status" value={context.application_status || ""}
          onChange={(event) => change({ application_status: event.target.value })}>
          {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </details>
    <details>
      {disclosureTitle(FileText, "Original CV text")}
      <label>CV text<textarea aria-label="Original CV text" rows={10} value={resumeText}
        onChange={(event) => onResumeTextChange?.(event.target.value)} /></label>
    </details>
    <details>
      {disclosureTitle(Settings2, "Advanced AI settings")}
      <p>AI model: {selectedModel || "Unavailable (check backend configuration)"}</p>
      {onLmTimeoutChange ? <label>AI timeout (seconds)
        <input aria-label="AI timeout (seconds)" type="number" min={30} max={1800} value={lmTimeout}
          onChange={(event) => { if (event.target.validity.valid && event.target.value) onLmTimeoutChange(Number(event.target.value)); }} />
      </label> : <p>AI timeout: {lmTimeout} seconds</p>}
    </details>
  </div>;
}
