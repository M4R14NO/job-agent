// Throwaway #70: compare three Job & AI layouts via ?variant=A/B/C.
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { Button, ChakraProvider } from "@chakra-ui/react";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, CalendarDays, ChevronDown, ClipboardList,
  FileText, FolderOpen, Mail, Pencil, Plus, Settings2, Sparkles } from "lucide-react";
import { APPLICATION_STATUSES } from "../workflow/profiles/applications";
import { system } from "../theme";
import "../styles.css";
import "./review-workspace.css";
import "./job-ai-prototype.css";

const jobs = [
  {title:"Senior Product Designer", company:"Northstar Studio", description:"Lead product discovery and build accessible design systems. Partner with engineers to ship and measure new features.", url:"https://example.org/design"},
  {title:"UX Researcher", company:"Orbit Labs", description:"", url:""}
];
const layouts = {A:"Focus", B:"Quick actions", C:"Guided"};
const scenarios = ["No job", "Linked job", "Missing description", "W1 review"];

function Switcher({scenario, change, variant, cycle}) {
  useEffect(() => {
    function key(e) {
      if (e.target.closest("input,textarea,select,[contenteditable]") || e.altKey || e.metaKey || e.ctrlKey) return;
      if (["ArrowLeft","ArrowRight"].includes(e.key)) cycle(e.key === "ArrowLeft" ? -1 : 1);
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [cycle]);
  return <nav aria-label="Mockup controls">
    <button aria-label="Previous layout" onClick={() => cycle(-1)}><ArrowLeft/></button>
    <strong>{variant} · {layouts[variant]}</strong>
    <button aria-label="Next layout" onClick={() => cycle(1)}><ArrowRight/></button>
    <select aria-label="Example state" value={scenario} onChange={e => change(Number(e.target.value))}>
      {scenarios.map((name,i) => <option value={i} key={name}>{name}</option>)}
    </select>
  </nav>;
}

function Fold({icon:Icon, title, children}) {
  return <details><summary><Icon/><span>{title}</span><ChevronDown className="cv-job-chevron"/></summary>{children}</details>;
}

function Prototype() {
  const initial = new URLSearchParams(location.search).get("variant");
  const [variant, setVariant] = useState(Object.hasOwn(layouts,initial) ? initial : "A");
  const [scenario, setScenario] = useState(1);
  const [job,setJob] = useState(jobs[0]);
  const [mode,setMode] = useState("");
  const [message,setMessage] = useState("");
  const [status,setStatus] = useState("in-prep");
  const [date,setDate] = useState("");
  const branch = scenario === 3;
  function cycle(delta) {
    const next = "ABC"[("ABC".indexOf(variant)+delta+3)%3];
    history.replaceState(null,"",`?variant=${next}`);
    setVariant(next);
  }
  function change(i) {
    setScenario(i);
    setJob(i === 0 ? null : jobs[i === 2 ? 1 : 0]);
    setMode("");
    setMessage("");
    setStatus(i ? "in-prep" : "");
    setDate("");
  }
  function edit(next) {
    setMessage("");
    setMode(next);
  }
  function save(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = mode === "saved" ? jobs[Number(data.get("saved"))]
      : Object.fromEntries([...data].map(([key,val]) => [key,val.trim()]));
    if (!Object.values(value).some(Boolean)) return setMessage("Enter a job description, title, company or URL.");
    setJob(value);
    if (!branch) setScenario(value.description ? 1 : 2);
    setMode("");
    setMessage("Job saved for this demo only.");
  }
  const choices = <div className="choices">
    <Button colorPalette="blue" onClick={() => edit("new")}><Plus/>Add job description</Button>
    <Button variant="outline" onClick={() => edit("saved")}><FolderOpen/>Select a saved job</Button>
  </div>;
  const intro = <p>Link a job to check the fit, tailor your CV and draft a cover letter.</p>;
  const summary = job && <section>
    <div className="line"><div><h2><BriefcaseBusiness/>{job.title || "Untitled job"}</h2>
      <p>{[job.company, APPLICATION_STATUSES.find(([id]) => id === status)[1], date].filter(Boolean).join(" · ")}</p></div>
      <Button variant="ghost" onClick={() => edit("edit")}><Pencil/>Edit</Button>
    </div>
    {(job.description || job.url) && <Fold title="Job details" icon={FileText}>
      <p style={{whiteSpace:"pre-wrap"}}>{job.description}</p><p>{job.url}</p>
    </Fold>}
  </section>;
  const actions = [
    [ClipboardList,"Check job fit","Compare requirements with evidence in your CV."],
    [Sparkles,branch ? "Adapt CV to new job" : "Create tailored copy",branch ? "Adapt this draft only when you’re ready." : "Keep your original CV unchanged."],
    [Mail,"Open cover letter","Draft a letter for this role."]
  ];
  function action(i) {
    const [Icon,label] = actions[i];
    return <Button key={label} colorPalette={i === 0 ? "blue" : "gray"} variant={i === 0 ? "solid" : "outline"}
      onClick={() => setMessage(`${label} · Preview only. No AI request or document changes.`)}><Icon/>{label}</Button>;
  }
  const missing = job && !job.description && <section>
    <h2>Complete the job details</h2><p>Add the description to check job fit and open the cover letter.</p>
    <Button colorPalette="blue" onClick={() => edit("edit")}><Plus/>Add job description</Button>
    {!branch && action(1)}
  </section>;
  const ready = Boolean(job?.description);
  return <main className="demo">
    <header><strong><FileText/>Alex Rivers</strong><span>Mockup #70 · Local demo</span></header>
    <article>
      <div className="cv-workspace-tabs"><button disabled>Content</button><button disabled>Design</button><button aria-selected="true">Job &amp; AI</button></div>
      <div className="cv-workspace-job-ai">
        {mode ? <form onSubmit={save}>
          <h2><BriefcaseBusiness/>{mode === "saved" ? "Select a saved job" : job ? "Edit job" : "Add job description"}</h2>
          {mode === "saved" ? <label>Saved job<select name="saved" required autoFocus defaultValue="">
            <option value="" disabled>Choose a job</option>{jobs.map((j,i) => <option key={i} value={i}>{j.title} · {j.company}</option>)}
          </select></label> : <>
            <label>Job description<textarea name="description" autoFocus rows={6} defaultValue={job?.description} placeholder="Paste the job posting here"/></label>
            <label>Job title<input name="title" defaultValue={job?.title}/></label>
            <label>Company<input name="company" defaultValue={job?.company}/></label>
            <label>Job URL<input type="url" name="url" defaultValue={job?.url}/></label>
          </>}
          <p>Save for this demo only. Cancel discards these edits.</p>
          {message && <p role="alert">{message}</p>}
          <div className="line"><Button type="button" variant="ghost" onClick={() => edit("")}>Cancel</Button>
            <Button type="submit" colorPalette="blue">{mode === "saved" ? "Link job" : "Save job"}</Button></div>
        </form> : <>
          {variant === "A" && (job ? <>
            {summary}
            {ready && <section><h2>Next steps</h2>{action(0)}
              <div className="choices">{action(1)}{action(2)}</div><p>{actions[1][2]}</p></section>}
          </> : <section className="welcome"><BriefcaseBusiness/><h2>Which job is this CV for?</h2>{intro}{choices}</section>)}
          {variant === "B" && (job ? <>
            {ready && <section><h2>Tools for {job.company || job.title || "this job"}</h2>
              <div className="choices">{[0,1,2].map(action)}</div></section>}
            {summary}
          </> : <section><h2><BriefcaseBusiness/>Target job</h2>{choices}{intro}</section>)}
          {variant === "C" && <div className="steps">
            <section>{job ? summary : <><h2>Choose your target job</h2>{intro}{choices}</>}</section>
            {ready && actions.map(([,label,detail],i) => <section key={label}><p>{detail}</p>{action(i)}</section>)}
          </div>}
          {missing}
          {message && <p role="status">{message}</p>}
        </>}
        <section>
          <Fold icon={CalendarDays} title="Application details">
            <label>Application status<select value={status} onChange={e => setStatus(e.target.value)}>
              {APPLICATION_STATUSES.map(([id,name]) => <option key={id} value={id}>{name}</option>)}
            </select></label>
            <label>Application date<input type="date" value={date} onChange={e => setDate(e.target.value)}/></label>
            <p>Changes apply immediately to this demo only.</p>
          </Fold>
          <Fold icon={FileText} title="Original CV text"><p>Alex Rivers · Product designer specialising in accessible design systems.</p></Fold>
          <Fold icon={Settings2} title="Advanced AI settings"><p>Demo model · No AI requests</p></Fold>
        </section>
      </div>
    </article>
    <aside><img src="/template-previews/preview-awesomecv.png" alt="Sample CV preview"/></aside>
    <Switcher {...{scenario,change,variant,cycle}}/>
  </main>;
}

if (import.meta.env.DEV) createRoot(document.getElementById("root")).render(
  <ChakraProvider value={system}>
    <Prototype/>
  </ChakraProvider>
);
