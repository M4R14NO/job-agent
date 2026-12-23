import { useContext, useId, useState } from "react";
import { Button } from "@chakra-ui/react";
import { BriefcaseBusiness, CalendarDays, ChevronDown, FileText, Settings2, Sparkles } from "lucide-react";
import { buildNextVersionedProfileId } from "../workflow/profiles/profileIdUtils";
import CvRequirementCheck from "./CvRequirementCheck";
import CvCoverLetter from "./CvCoverLetter";
import CvPassageContext from "./CvPassageContext";

const STATUSES = [
  ["", "Not set"], ["in-prep", "In preparation"], ["applied", "Applied"],
  ["invited", "Invited"], ["interviewing", "Interviewing"], ["offer", "Offer"],
  ["rejected", "Rejected"], ["closed", "Closed"]
];

export default function CvJobAiPanel({
  profileId, cvData, outputLanguage, profiles = [], applicationContext = {}, onApplicationContextChange,
  resumeText = "", onResumeTextChange, selectedModel, lmTimeout, onLmTimeoutChange,
  saveState, onCreateTailoredCopy, onAdapt, adaptationDisabled, busy, error, onPassageAccept
}) {
  const passageEditor = useContext(CvPassageContext);
  const id = useId();
  const [adding, setAdding] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyName, setCopyName] = useState("");
  const context = applicationContext;
  const hasJob = Boolean(context.job_title || context.company || context.job_description || context.job_url);
  const savedJobs = profiles.filter((profile, index, all) =>
    (profile.job_title || profile.job_description || profile.job_url)
    && all.findIndex((other) => other.job_url === profile.job_url
      && other.job_title === profile.job_title && other.company === profile.company) === index);
  const change = (key, value) => onApplicationContextChange?.((previous) => ({ ...previous, [key]: value }));
  const field = (key, label, type = "text") => <label>
    {label}
    <input type={type} aria-label={label} value={context[key] || ""}
      onChange={(event) => change(key, event.target.value)} />
  </label>;
  const copyExists = profiles.some((profile) => profile.profile_id === copyName.trim());
  const copyDisabled = busy || saveState?.hasChanges || !resumeText.trim() || !selectedModel || !onCreateTailoredCopy;
  const disclosureTitle = (Icon, title) => <summary>
    <Icon size={18} aria-hidden="true" /><span>{title}</span>
    <ChevronDown size={18} className="cv-job-chevron" aria-hidden="true" />
  </summary>;
  return <div className="cv-workspace-job-ai">
    <section aria-label="Target job">
      <h2><BriefcaseBusiness size={18} aria-hidden="true" />Target job</h2>
      {hasJob ? <div className="cv-target-job-summary">
        <strong>{context.job_title || "Untitled job"}</strong>
        <p>{context.company || "Company not set"} · {STATUSES.find(([value]) => value === context.application_status)?.[1] || "Not set"}
          {context.application_date ? ` · ${context.application_date}` : ""}</p>
      </div> : <p>No job linked to this CV.</p>}
      {!hasJob && <div className="cv-job-actions">
        <Button variant="outline" onClick={() => setAdding(true)}>Add job description</Button>
        <Button variant="outline" onClick={() => setSelecting((open) => !open)}>Select a saved job</Button>
      </div>}
      {selecting && <label>Saved job
        <select aria-label="Saved job" defaultValue="" onChange={(event) => {
          const job = savedJobs.find((profile) => profile.profile_id === event.target.value);
          if (!job) return;
          onApplicationContextChange?.((previous) => ({
            ...previous, job_title: job.job_title || "", company: job.company || "",
            job_url: job.job_url || "", job_description: job.job_description || "",
            application_date: "", application_status: ""
          }));
          setSelecting(false);
        }}>
          <option value="">Select a saved job</option>
          {savedJobs.map((job) => <option key={job.profile_id} value={job.profile_id}>{job.job_title || "Untitled job"} · {job.company}</option>)}
        </select>
        {!savedJobs.length && <p>No saved jobs available. Add a job description instead.</p>}
      </label>}
      <details open={adding || undefined}>
        {disclosureTitle(BriefcaseBusiness, "Job description")}
        {field("job_title", "Job title")}
        {field("company", "Company")}
        {field("job_url", "Job URL", "url")}
        <label>Job description
          <textarea aria-label="Job description" rows={10} value={context.job_description || ""}
            onChange={(event) => change("job_description", event.target.value)} />
        </label>
        <Button variant="outline" onClick={(event) => {
          event.currentTarget.closest("details").open = false;
          setAdding(false);
        }}>Done editing</Button>
      </details>
      <details>
        {disclosureTitle(CalendarDays, "Application details")}
        {field("application_date", "Application date", "date")}
        <label>Application status
          <select aria-label="Application status" value={context.application_status || ""}
            onChange={(event) => change("application_status", event.target.value)}>
            {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </details>
    </section>
    <CvCoverLetter profileId={profileId} cvData={cvData} job={context} outputLanguage={outputLanguage}
      model={selectedModel} lmTimeout={lmTimeout} />
    <CvRequirementCheck key={profileId} documentId={profileId} cvData={cvData} jobDescription={context.job_description || ""}
      onPassageAccept={onPassageAccept || (passageEditor ? (...args) => passageEditor.current?.accept(...args) ?? false : undefined)}
      model={selectedModel} lmTimeout={lmTimeout} />
    <section aria-label="AI tailoring">
      <h2><Sparkles size={18} aria-hidden="true" />AI tailoring</h2>
      {onAdapt ? <Button colorPalette="blue" disabled={busy || adaptationDisabled} onClick={onAdapt}>Adapt CV to new job</Button>
        : <Button colorPalette="blue" disabled={copyDisabled} onClick={() => {
          setCopyName(buildNextVersionedProfileId({ profileId, existingIds: profiles.map((profile) => profile.profile_id) }));
          setCopyOpen(true);
        }}>Create tailored copy</Button>}
      {!onAdapt && <p>The original CV stays unchanged. Save changes before creating a tailored copy.</p>}
      {busy && <p role="status">Tailoring CV...</p>}
      {error && <p role="alert">{error}</p>}
      {copyOpen && <form aria-labelledby={`${id}-copy-title`} onSubmit={(event) => {
        event.preventDefault();
        if (copyDisabled || copyExists || !copyName.trim() || copyName.trim() === profileId) return;
        setCopyOpen(false);
        onCreateTailoredCopy({ targetProfileId: copyName.trim(), allowOverwrite: false });
      }}>
        <h3 id={`${id}-copy-title`}>Create tailored copy</h3>
        <label>New CV name<input aria-label="New CV name" required pattern="[a-z0-9]+(-[a-z0-9]+)*"
          value={copyName} onChange={(event) => setCopyName(event.target.value)} /></label>
        {copyExists && <p role="alert">Choose a new name. Existing CVs cannot be overwritten here.</p>}
        <Button type="submit" colorPalette="blue" disabled={copyDisabled || copyExists || !copyName.trim() || copyName.trim() === profileId}>Create copy</Button>
        <Button variant="ghost" onClick={() => setCopyOpen(false)}>Cancel</Button>
      </form>}
    </section>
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
