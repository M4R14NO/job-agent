import { useEffect, useRef, useState } from "react";
import { Button } from "@chakra-ui/react";
import { ArrowLeft, Mail, Sparkles } from "lucide-react";
import { generateCoverLetter, loadCoverLetter, saveCoverLetter } from "../api/llm";
import { CV_OUTPUT_LANGUAGES } from "../constants/outputLanguages";
import { cvSource } from "../workflow/cvPassages";
import AppDialog from "./AppDialog";

export default function CvCoverLetter({ profileId, cvData, job, outputLanguage, model, lmTimeout }) {
  const [open, setOpen] = useState(false);
  const context = {
    profile_id: profileId, job_title: job.job_title || "", company: job.company || "",
    job_url: job.job_url || "", job_description: job.job_description || "",
  };
  const language = CV_OUTPUT_LANGUAGES.find(({ value }) => value === outputLanguage);
  const resume = cvSource(cvData).join("\n");
  const missing = [!resume && "CV content", !language && "output language", !model && "AI model"].filter(Boolean);
  const target = [context.job_title, context.company].filter(Boolean).join(" · ") || context.job_description.slice(0, 100);
  return <section aria-label="Cover letter">
    <h2><Mail size={18} aria-hidden="true" />Cover letter</h2>
    {!profileId && <p>Save a CV first.</p>}
    {!context.job_description.trim() && <p>Add a job description first.</p>}
    <Button variant="outline" disabled={!profileId || !context.job_description.trim()} onClick={() => setOpen(true)}>
      Open cover letter
    </Button>
    {open && <LetterEditor key={JSON.stringify(context)} context={context} target={target} language={language}
      model={model} lmTimeout={lmTimeout} resume={resume} missing={missing} onClose={() => setOpen(false)} />}
  </section>;
}

function useLetterDraft({ context, language, model, lmTimeout, resume }) {
  const generation = useRef(null);
  const [saved, setSaved] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState("loading");
  const [error, setError] = useState("");
  const dirty = saved !== null && saved !== text;
  useEffect(() => {
    if (!dirty) return;
    const guard = (event) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  useEffect(() => {
    const controller = new AbortController();
    loadCoverLetter(context, controller.signal).then((value) => {
      if (controller.signal.aborted) return;
      setText(value);
      setSaved(value);
      setBusy("");
    }, (err) => {
      if (controller.signal.aborted) return;
      setError(err.message);
      setBusy("");
    });
    return () => {
      controller.abort();
      generation.current?.abort();
    };
  }, []);
  const generate = async () => {
    const controller = new AbortController();
    generation.current = controller;
    setBusy("generating");
    setError("");
    try {
      const { job_title, company, job_description, job_url } = context;
      const draft = await generateCoverLetter({
        job_title, company, job_description, job_url, resume_text: resume,
        output_language: language.value, model, lm_timeout: lmTimeout,
      }, controller.signal);
      if (!controller.signal.aborted) setText(draft);
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      if (!controller.signal.aborted) setBusy("");
    }
  };
  const save = async () => {
    setBusy("saving");
    setError("");
    try {
      await saveCoverLetter({ ...context, cover_letter: text });
      setSaved(text);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };
  const cancel = () => {
    generation.current.abort();
    setBusy("");
  };
  return { saved, dirty, text, setText, busy, error, generate, cancel, save };
}

function LetterEditor(props) {
  const { context, target, language, missing, onClose } = props;
  const { saved, dirty, text, setText, busy, error, generate, cancel, save } = useLetterDraft(props);
  const dialog = useRef(null);
  const [confirmation, setConfirmation] = useState(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resize = () => {
      node.style.setProperty("--letter-height", `${viewport.height}px`);
      node.style.top = `${viewport.offsetTop}px`;
    };
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
    };
  }, []);
  const back = () => {
    if (busy === "saving") return;
    if (dirty) setConfirmation("discard");
    else onClose();
  };
  return <dialog className="cv-letter" ref={dialog} aria-label="Cover letter" onCancel={(event) => {
    event.preventDefault();
    back();
  }}>
    <header>
      <Button variant="ghost" disabled={busy === "saving"} onClick={back}><ArrowLeft size={18} />Back</Button>
      <h2>Cover letter</h2>
    </header>
    <div className="cv-letter-body">
      <div className="cv-target-job-summary">
        <strong>{target}</strong>
        <p>{context.profile_id} · {language?.label}</p>
      </div>
      {missing.length > 0 && <p>Missing: {missing.join(", ")}.</p>}
      {busy === "generating"
        ? <Button variant="outline" onClick={cancel}>Cancel generation</Button>
        : <Button variant="outline" disabled={!!busy || saved === null || !!missing.length}
            onClick={() => text || dirty ? setConfirmation("replace") : generate()}>
          <Sparkles size={16} />{text ? "Regenerate draft" : "Generate draft"}
        </Button>}
      <textarea aria-label="Cover letter draft" placeholder="Write your letter or generate a draft from this CV."
        readOnly={!!busy || saved === null} value={text} onChange={(event) => setText(event.target.value)} />
    </div>
    {error && <p role="alert">{error}</p>}
    <footer>
      <p role="status">{busy === "loading" ? "Loading..." : busy === "generating" ? "Drafting and checking..."
        : busy === "saving" ? "Saving..." : dirty ? "Unsaved changes" : saved ? "Saved" : "Separate from CV and PDF"}</p>
      <Button colorPalette="blue" disabled={!!busy || !dirty || !text.trim()} onClick={save}>Save draft</Button>
    </footer>
    {confirmation && <AppDialog onCancel={() => setConfirmation(null)}
      title={confirmation === "discard" ? "Discard unsaved cover letter changes?" : "Replace the current letter with a new draft?"}>
      <p className="helper">Your saved copy stays unchanged until you save.</p>
      <div className="modal-actions">
        <button type="button" className="secondary" onClick={() => setConfirmation(null)}>Cancel</button>
        <button type="button" className="btn-danger" onClick={() => {
          setConfirmation(null);
          if (confirmation === "discard") onClose();
          else generate();
        }}>{confirmation === "discard" ? "Discard changes" : "Replace draft"}</button>
      </div>
    </AppDialog>}
  </dialog>;
}
