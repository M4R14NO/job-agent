// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { ChakraProvider } from "@chakra-ui/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { system } from "../theme";
import * as api from "../api/llm";
import CvJobAiPanel from "./CvJobAiPanel";
import CvReviewWorkspace from "./CvReviewWorkspace";
import CvReview from "./CvReview";

vi.mock("../api/llm", () => ({
  generateCoverLetter: vi.fn(), loadCoverLetter: vi.fn(), saveCoverLetter: vi.fn(),
  checkCvRequirements: vi.fn(), suggestCvSection: vi.fn(), previewCvMapping: vi.fn(),
}));
let host, root;
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});
const mount = async (props = {}) => act(async () => {
  root.render(<ChakraProvider value={system}><CvJobAiPanel profileId="test-cv"
    applicationContext={{ job_description: "Use Python for APIs." }}
    cvData={{ experience: [{ highlights: ["Built Python APIs."] }] }}
    selectedModel="test-model" {...props} /></ChakraProvider>);
});
const click = async (label) => act(async () => {
  const scope = document.querySelector("dialog.modal[open]") || host;
  const button = [...scope.querySelectorAll("button")].find((item) => item.textContent === label);
  expect(button).toBeDefined();
  button.click();
});

it("edits and saves a separate letter from the active CV and reopens it for the same job", async () => {
  api.loadCoverLetter.mockResolvedValueOnce("").mockResolvedValueOnce("Second").mockResolvedValueOnce("My\n\nletter");
  api.generateCoverLetter.mockResolvedValue("Generated");
  const props = { outputLanguage: "german", resumeText: "Stale source", applicationContext: {
    job_title: "Engineer", company: "First", job_description: "Python",
  }};
  await mount(props);
  await click("Open cover letter");
  const text = () => host.querySelector('[aria-label="Cover letter draft"]');
  expect(host.querySelector("dialog").textContent).toContain("German");
  expect(api.generateCoverLetter).not.toHaveBeenCalled();
  await click("Generate draft");
  expect(api.generateCoverLetter).toHaveBeenCalledWith(expect.objectContaining({
    output_language: "german", resume_text: "experience[1].highlights[1]: Built Python APIs.",
    job_title: "Engineer",
  }), expect.any(AbortSignal));
  expect(text().value).toBe("Generated");
  await act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(text(), "My\n\nletter");
    text().dispatchEvent(new Event("input", { bubbles: true }));
  });

  await click("Save draft");
  expect(api.saveCoverLetter).toHaveBeenCalledWith(expect.objectContaining({
    profile_id: "test-cv", company: "First", cover_letter: "My\n\nletter",
  }));
  await click("Back");
  await mount();
  await click("Open cover letter");
  expect(text().value).toBe("Second");
  await click("Back");
  await mount(props);
  await click("Open cover letter");
  expect(text().value).toBe("My\n\nletter");
});

it("protects edits on declined regeneration, verification failure and late completion after cancel", async () => {
  api.loadCoverLetter.mockResolvedValue("Original");
  await mount({ outputLanguage: "english" });
  await click("Open cover letter");
  await click("Regenerate draft");
  await click("Cancel");
  expect(api.generateCoverLetter).not.toHaveBeenCalled();
  api.generateCoverLetter.mockRejectedValueOnce(new Error("Could not verify"));
  await click("Regenerate draft");
  await click("Replace draft");
  expect(host.querySelector("dialog [role=alert]").textContent).toContain("Could not verify");
  let resolve;
  api.generateCoverLetter.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
  await click("Regenerate draft");
  await click("Replace draft");
  await click("Cancel generation");
  await act(() => resolve("Late draft"));
  expect(host.querySelector('[aria-label="Cover letter draft"]').value).toBe("Original");
});

it("keeps unsaved letter text on Escape and discards only after confirmation", async () => {
  api.loadCoverLetter.mockResolvedValue("");
  api.generateCoverLetter.mockResolvedValue("Draft");
  await mount({ outputLanguage: "english" });
  await click("Open cover letter");
  await click("Generate draft");
  await click("Back");
  await act(() => {
    document.querySelector("dialog.modal").dispatchEvent(new Event("cancel", { cancelable: true }));
  });
  expect(document.querySelector("dialog.modal")).toBeNull();
  expect(host.querySelector('[aria-label="Cover letter draft"]').value).toBe("Draft");
  await click("Back");
  await click("Discard changes");
  expect(host.querySelector("dialog")).toBeNull();
  expect(api.saveCoverLetter).not.toHaveBeenCalled();
});

it.each([
  ["Built Python APIs.", 15, 26],
  ["\u{1F9EA}\nBuilt Python APIs.", 17, 28],
])("opens the verified multiline passage %s without generation and accepts only that passage", async (text, start, end) => {
  const onPassageAccept = vi.fn();
  const cvData = { summary: text, experience: [] };
  api.checkCvRequirements.mockResolvedValue({ requirements: [{
    requirement: "Python", status: "weak", job_quote: "Use Python for APIs.",
    cv_quote: "Python APIs", job_start: 0, job_end: 20, cv_start: start, cv_end: end,
  }] });
  api.suggestCvSection.mockResolvedValue({ suggestion: "Built APIs with Python.", reason: "Highlights Python." });
  await mount({ cvData, onPassageAccept, outputLanguage: "english" });
  await click("Check requirements");
  await click("Improve wording");
  await click("Find best placement");
  expect(host.querySelector('[aria-label="Target passage"]').textContent).toContain("Built Python APIs.");
  expect(api.suggestCvSection).not.toHaveBeenCalled();
  await click("Generate suggestion");
  expect(api.suggestCvSection).toHaveBeenCalledWith(expect.objectContaining({
    text, requirement: "Python", job_quote: "Use Python for APIs.", output_language: "english",
  }));
  await click("Regenerate");
  expect(api.suggestCvSection.mock.lastCall[0].previous_suggestion).toBe("Built APIs with Python.");
  await click("Replace text");
  expect(onPassageAccept).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ path: ["summary"], text }),
    "Built APIs with Python.", cvData
  );
});

it.each(["undo", "recheck"])("rewrites verified text, appends a bullet and supports %s without overwriting siblings", async (action) => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  api.previewCvMapping.mockReturnValue(new Promise(() => {}));
  const canonical = { profile_id: "test-cv", data: {
    summary: "Keep summary.", experience: [{ id: "role", title: "Engineer", bullets: [
      { id: "first", text: "Built Python APIs." }, { id: "second", text: "Keep second bullet." },
    ] }],
  }};
  let before, latest;
  api.checkCvRequirements.mockImplementation(async ({ cv_text }) => {
    const start = Array.from(cv_text).join("").indexOf("Built Python APIs.");
    return { requirements: [{
      requirement: "Python", status: "weak", job_quote: "Use Python for APIs.",
      cv_quote: "Built Python APIs.", job_start: 0, job_end: 20, cv_start: start, cv_end: start + 18,
    }, { requirement: "Kubernetes", status: "not_mentioned", job_quote: "Use Python for APIs.", job_start: 0 }] };
  });
  api.suggestCvSection.mockResolvedValue({ suggestion: "Built APIs with Python.", reason: "Reorders existing evidence." });
  function Harness() {
    const [data, setData] = useState(canonical.data);
    return <CvReviewWorkspace profileId="test-cv" initialEditorTab="job-ai" pdfUrl="blob:preview"
      saveState={{ status: "saved", savedRevision: 7 }}
      jobAi={<CvJobAiPanel profileId="test-cv" cvData={data} selectedModel="test-model"
        applicationContext={{ job_description: "Use Python for APIs." }} />}>
      <CvReview workspaceMode canonical={canonical} model="test-model" templateId="awesomecv"
        onDraftStateChange={({ payload }) => {
          latest = payload.data;
          setData((previous) => JSON.stringify(previous) === JSON.stringify(payload.data) ? previous : payload.data);
        }} />
    </CvReviewWorkspace>;
  }
  await act(async () => root.render(<ChakraProvider value={system}><Harness /></ChakraProvider>));
  before = latest;
  await click("Check requirements");
  await click("Improve wording");
  await click("Find best placement");
  await click("Generate suggestion");
  await click("Replace text");
  expect(latest).toEqual({
    ...before, experience: [{ ...before.experience[0], bullets: [
      { ...before.experience[0].bullets[0], text: "Built APIs with Python." }, before.experience[0].bullets[1],
    ] }],
  });
  const afterRewrite = latest;
  await click("Next requirement");
  await enterNotes("Deployed Kubernetes.");
  await click("Find best placement");
  await act(async () => host.querySelector(".cv-guide-options button").click());
  api.suggestCvSection.mockResolvedValue({ suggestion: "Deployed Kubernetes.", reason: "Uses notes." });
  await click("Generate suggestion");
  expect(latest).toEqual(afterRewrite);
  await click("Add to CV");
  expect(latest.experience[0].bullets).toEqual([...afterRewrite.experience[0].bullets,
    { id: expect.any(String), source_id: null, text: "Deployed Kubernetes." }]);
  expect(host.textContent).toContain("2 of 2 edited");
  const confirmation = host.querySelector(".cv-guide-done").textContent;
  expect(confirmation).toContain("New bullet · Engineer");
  expect(confirmation).toContain("Deployed Kubernetes.");
  expect(confirmation).toContain("All changes saved · Last saved: version 7 · Preview up to date");
  expect(api.checkCvRequirements).toHaveBeenCalledTimes(1);
  if (action === "undo") {
    await click("Undo change");
    expect(latest).toEqual(afterRewrite);
    expect(host.textContent).toContain("1 of 2 edited");
    expect(host.textContent).not.toContain("Result out of date");
    return;
  }
  await click("Recheck requirements");
  expect(api.checkCvRequirements.mock.lastCall[0].cv_text).toContain("Deployed Kubernetes.");
  expect(host.textContent).toContain("0 of 2 edited");
});
const enterNotes = async (value) => act(async () => {
  const input = host.querySelector('[aria-label="Add your experience"]');
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
});

it("waits for the accepted draft before rechecking and sends the newly appended skill", async () => {
  const cvData = { skills: [{ category: "Languages", items: ["Python"] }] };
  const next = { skills: [{ category: "Languages", items: ["Python", "Go"] }] };
  const onPassageAccept = vi.fn(() => next);
  api.checkCvRequirements.mockResolvedValue({ requirements: [{
    requirement: "Go", status: "not_mentioned", job_quote: "Go", job_start: 0
  }] });
  api.suggestCvSection.mockResolvedValue({ suggestion: "Go", reason: "Uses notes." });
  await mount({ cvData, onPassageAccept });
  await click("Check requirements");
  await click("Add experience");
  await enterNotes("Go");
  await click("Find best placement");
  await act(async () => host.querySelector(".cv-guide-options button").click());
  await click("Generate suggestion");
  await click("Add to CV");
  await click("Recheck requirements");
  expect(api.checkCvRequirements).toHaveBeenCalledTimes(1);
  await mount({ cvData: next, onPassageAccept });
  await click("Recheck requirements");
  expect(api.checkCvRequirements.mock.lastCall[0].cv_text).toContain("skills[1].items[2]: Go");
  expect(host.textContent).not.toContain("Result out of date");
});
  it("asks for own experience and a manual target when no evidence is linked, then rejects back to the requirement", async () => {
    vi.stubGlobal("requestAnimationFrame", (callback) => callback());
    api.checkCvRequirements.mockResolvedValue({ requirements: [{
      requirement: "Kubernetes", status: "not_mentioned", job_quote: "Use Python for APIs.",
      cv_quote: null, job_start: 0, job_end: 20, cv_start: null, cv_end: null,
    }] });
    api.suggestCvSection.mockResolvedValue({ suggestion: "Built Python APIs with Kubernetes.", reason: "Uses own experience." });
    const onPassageAccept = vi.fn();
    await mount({ cvData: { summary: "Built Python APIs." }, onPassageAccept });
    await click("Check requirements");
    const details = host.querySelector(".cv-requirement-list details");
    details.open = true;
    await click("Add experience");
    expect(host.querySelector('[aria-label="Add your experience"]')).not.toBeNull();
    await click("Find best placement");
    expect(host.querySelector(".cv-guide-options")).toBeNull();
    await enterNotes("Built APIs with Kubernetes.");
    await click("Find best placement");
    await act(async () => host.querySelector(".cv-guide-options button").click());
    await click("Generate suggestion");
    expect(api.suggestCvSection).toHaveBeenCalledWith(expect.objectContaining({ experience: "Built APIs with Kubernetes." }));
    await click("Discard");
    expect(host.querySelector('[aria-label="Target passage"]')).toBeNull();
    expect(details.open).toBe(true);
    expect(document.activeElement).toBe(details.querySelector("summary"));
    expect(onPassageAccept).not.toHaveBeenCalled();
  });

  it("requires manual selection for cross-field evidence and blocks a late proposal after source edits", async () => {
    api.checkCvRequirements.mockResolvedValue({ requirements: [{
      requirement: "Python", status: "weak", job_quote: "Use Python for APIs.",
      cv_quote: "Built Python APIs.", job_start: 0, job_end: 20, cv_start: 0, cv_end: 18,
    }] });
    let resolve;
    api.suggestCvSection.mockReturnValue(new Promise((done) => { resolve = done; }));
    const onPassageAccept = vi.fn();
    await mount({ cvData: { summary: "Built Python APIs." }, onPassageAccept });
    await click("Check requirements");
    await click("Improve wording");
    await click("Find best placement");
    expect(host.querySelector('.cv-guide-options [aria-pressed="true"]')).toBeNull();
    await act(async () => host.querySelector(".cv-guide-options button").click());
    await click("Generate suggestion");
    await mount({ cvData: { summary: "My newer text." }, onPassageAccept });
    await mount({ cvData: { summary: "Built Python APIs." }, onPassageAccept });
    await act(async () => resolve({ suggestion: "Built APIs with Python.", reason: "Late response." }));
    expect(host.textContent).toContain("Source changed.");
    expect(host.textContent).not.toContain("Late response.");
    expect(onPassageAccept).not.toHaveBeenCalled();
  });

it("checks only on demand using current CV edits and marks the result outdated after an edit", async () => {
  api.checkCvRequirements.mockResolvedValue({ requirements: [{
    requirement: "Python", status: "supported", job_quote: "Use Python for APIs.",
    cv_quote: "Built Python APIs.", job_start: 0, job_end: 20, cv_start: 0, cv_end: 18,
  }] });
  const onResumeTextChange = vi.fn();
  await mount({ onResumeTextChange });
  expect(api.checkCvRequirements).not.toHaveBeenCalled();
  await click("Check requirements");
  expect(api.checkCvRequirements).toHaveBeenCalledWith(expect.objectContaining({
    cv_text: expect.stringContaining("Built Python APIs."),
    job_description: "Use Python for APIs.",
  }));
  expect(host.textContent).toContain("Supported");
  expect(host.querySelector('[aria-label="Job fit"] details')).not.toBeNull();
  expect(host.querySelector(".cv-requirement-sources").textContent).toContain(
    "experience[1].highlights[1]: Built Python APIs."
  );
  await mount({ cvData: { experience: [{ highlights: ["Built Go APIs."] }] }, onResumeTextChange });
  expect(host.textContent).toContain("Result out of date");
  expect(api.checkCvRequirements).toHaveBeenCalledTimes(1);
  expect(onResumeTextChange).not.toHaveBeenCalled();
});

it("focuses one job entry at a time and keeps this CV's application history", async () => {
  const context = { application_status: "applied", application_date: "2026-01-01" };
  const onApplicationContextChange = vi.fn();
  await mount({ applicationContext: context, onApplicationContextChange,
    profiles: [{ profile_id: "other", company: "Orbit", application_status: "closed" }] });
  expect(host.querySelector('[aria-label="Job description"]')).toBeNull();
  expect(host.textContent).not.toContain("Check requirements");
  await click("Add job description");
  expect(document.activeElement.getAttribute("aria-label")).toBe("Job description");
  await click("Close editor");
  await new Promise(requestAnimationFrame);
  expect(document.activeElement.textContent).toBe("Add job description");
  await click("Select a saved job");
  await click("Back");
  await new Promise(requestAnimationFrame);
  expect(document.activeElement.textContent).toBe("Select a saved job");
  await click("Select a saved job");
  const select = document.activeElement;
  expect(select.getAttribute("aria-label")).toBe("Saved job");
  await act(() => {
    select.value = "other";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });

  expect(onApplicationContextChange.mock.calls[0][0](context)).toMatchObject({ ...context, company: "Orbit" });
  expect(api.checkCvRequirements).not.toHaveBeenCalled();
});

it("keeps captured evidence stale when a description is cleared and restored", async () => {
  api.checkCvRequirements.mockResolvedValue({ requirements: [{
    requirement: "Python", status: "supported", job_quote: "Use Python for APIs.",
    cv_quote: "Built Python APIs.", job_start: 0, job_end: 20, cv_start: 0, cv_end: 18,
  }] });
  await mount();
  await click("Check requirements");
  await mount({ applicationContext: {} });
  await mount();
  expect(host.textContent).toContain("Result out of date");
  expect(host.textContent).toContain("Supported");
  expect(api.checkCvRequirements).toHaveBeenCalledTimes(1);
});

it("shows incomplete results with a potential cause and offers a non-mutating retry", async () => {
  const onResumeTextChange = vi.fn(), onApplicationContextChange = vi.fn();
  api.checkCvRequirements.mockResolvedValueOnce({
    complete: false, rejected_count: 3,
    warning: "Potential cause: model quotes could not be found as contiguous source passages.",
    requirements: [{
      requirement: "Identifikation von Use Cases", status: "not_mentioned",
      job_quote: "Use Python for APIs.", cv_quote: null,
      job_start: 0, job_end: 20, cv_start: null, cv_end: null,
    }],
  }).mockResolvedValueOnce({
    complete: true, rejected_count: 0, warning: null,
    requirements: [{
      requirement: "Python", status: "supported", job_quote: "Use Python for APIs.",
      cv_quote: "Built Python APIs.", job_start: 0, job_end: 20, cv_start: 26, cv_end: 44,
    }],
  });
  await mount({ onResumeTextChange, onApplicationContextChange });
  await click("Check requirements");
  const warning = host.querySelector('[role="alert"]');
  expect(warning.textContent).toContain("Incomplete");
  expect(warning.textContent).toContain("3");
  expect(warning.textContent).toContain("Potential cause:");
  expect(host.textContent).toContain("Identifikation von Use Cases");
  expect(host.textContent).toContain("Not mentioned");
  await click("Retry requirement check");
  expect(host.querySelector('[role="alert"]')).toBeNull();
  expect(host.textContent).toContain("Supported");
  expect(onResumeTextChange).not.toHaveBeenCalled();
  expect(onApplicationContextChange).not.toHaveBeenCalled();
});

it("surfaces a failure and retries without mutating CV or job context", async () => {
  const onResumeTextChange = vi.fn(), onApplicationContextChange = vi.fn();
  api.checkCvRequirements.mockRejectedValueOnce(new Error("Service unavailable"))
    .mockResolvedValueOnce({ requirements: [{
      requirement: "Python", status: "not_mentioned", job_quote: "Use Python for APIs.",
      cv_quote: null, job_start: 0, job_end: 20, cv_start: null, cv_end: null,
    }] });
  await mount({ onResumeTextChange, onApplicationContextChange });
  await click("Check requirements");
  expect(host.querySelector('[role="alert"]').textContent).toContain("Service unavailable");
  await click("Retry requirement check");
  expect(host.querySelector('[role="alert"]')).toBeNull();
  expect(host.textContent).toContain("Not mentioned");
  expect(onResumeTextChange).not.toHaveBeenCalled();
  expect(onApplicationContextChange).not.toHaveBeenCalled();
});

it("preserves API verification diagnostics instead of reporting a model connection failure", async () => {
  const actualApi = await vi.importActual("../api/llm");
  api.checkCvRequirements.mockImplementation(actualApi.checkCvRequirements);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
    detail: "The requirement check returned no verifiable requirements. "
      + "Potential cause: model quotes are not contiguous in the current sources "
      + "(e.g. ellipses or omitted CV field labels), "
      + "or a row has invalid fields or an inconsistent evidence category. Please retry.",
  }), { status: 502, headers: { "Content-Type": "application/json" } })));
  await mount();
  await click("Check requirements");
  const alert = host.querySelector('[role="alert"]');
  expect(alert.textContent).toContain("Potential cause:");
  expect(alert.textContent).toContain("omitted CV field labels");
  expect(alert.textContent).not.toContain("Check LM Studio");
  expect([...host.querySelectorAll("button")].find((item) =>
    item.textContent === "Retry requirement check").disabled).toBe(false);
});

it("marks an in-flight result outdated if the job changes and prevents duplicate requests", async () => {
  let resolve;
  api.checkCvRequirements.mockReturnValue(new Promise((done) => { resolve = done; }));
  await mount();
  await click("Check requirements");
  await mount({ applicationContext: { job_description: "Manage Kubernetes." } });
  await act(async () => resolve({ requirements: [{
    requirement: "Python", status: "supported", job_quote: "Use Python for APIs.",
    cv_quote: "Built Python APIs.", job_start: 0, job_end: 20, cv_start: 0, cv_end: 18,
  }] }));
  expect(host.textContent).toContain("Result out of date");
  expect(api.checkCvRequirements).toHaveBeenCalledTimes(1);
});

it("keeps the previous evidence read-only while a replacement check is pending", async () => {
  const result = { requirements: [{
    requirement: "Python", status: "weak", job_quote: "Use Python for APIs.",
    cv_quote: "Built Python APIs.", job_start: 0, job_end: 20, cv_start: 9, cv_end: 27,
  }] };
  let resolve;
  api.checkCvRequirements.mockResolvedValueOnce(result)
    .mockImplementationOnce(() => new Promise((done) => { resolve = done; }));
  await mount({ cvData: { summary: "Built Python APIs." }, onPassageAccept: vi.fn() });
  await click("Check requirements");
  await click("Check requirements");
  await click("Improve wording");
  expect(host.querySelector('[aria-label="Target passage"]')).toBeNull();
  await act(async () => resolve(result));
  await click("Improve wording");
  await click("Find best placement");
  expect(host.querySelector('.cv-guide-options [aria-pressed="true"]').textContent).toContain("Summary");
  expect(api.suggestCvSection).not.toHaveBeenCalled();
});

it("locates source lines correctly when a job description contains emoji", async () => {
  api.checkCvRequirements.mockResolvedValue({ requirements: [{
    requirement: "Python", status: "supported", job_quote: "Use Python for APIs.",
    cv_quote: "Built Python APIs.", job_start: 2, job_end: 22, cv_start: 0, cv_end: 18,
  }] });
  await mount({ applicationContext: { job_description: "\u{1F9EA}\nUse Python for APIs." } });
  await click("Check requirements");
  expect(host.textContent).toContain("Job description \u00b7 line 2");
});
