import { Button } from "@chakra-ui/react";
import { CheckCircle2, Circle, CircleDashed, ChevronDown, ListChecks } from "lucide-react";
import useCvRequirementCheck from "../hooks/useCvRequirementCheck";

const CATEGORIES = {
  supported: { label: "Supported", Icon: CheckCircle2 },
  weak: { label: "Weak evidence", Icon: CircleDashed },
  not_mentioned: { label: "Not mentioned", Icon: Circle }
};
const sourcePrefix = (source, offset) => Array.from(source).slice(0, offset).join("");
const lineNumber = (source, offset) => sourcePrefix(source, offset).split("\n").length;

export default function CvRequirementCheck({ cvData, jobDescription, model, lmTimeout }) {
  const { check, busy, error, missing, result, stale } = useCvRequirementCheck({
    cvData, jobDescription, model, lmTimeout
  });
  return <section aria-label="Job fit" className="cv-requirement-check">
    <h2><ListChecks size={18} aria-hidden="true" />Job fit</h2>
    <p>Evidence in this CV, not a score of your abilities. Missing evidence does not mean a missing skill.</p>
    <Button variant="outline" onClick={check} disabled={busy || missing.length > 0}>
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
      <ul aria-label="Requirements" className="cv-requirement-list">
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
      <details className="cv-requirement-sources">
        <summary><span>Source text used for this check</span><ChevronDown size={18} aria-hidden="true" /></summary>
        <strong>Job description source</strong>
        <pre>{result.jobDescription}</pre>
        <strong>Current CV source</strong>
        <pre>{result.cvText}</pre>
      </details>
    </>}
  </section>;
}
