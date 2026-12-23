// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { ChakraProvider } from "@chakra-ui/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { system } from "../theme";
import * as api from "../api/llm";
import CvJobAiPanel from "./CvJobAiPanel";

vi.mock("../api/llm", () => ({ checkCvRequirements: vi.fn() }));
let host, root;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.clearAllMocks();
});
const mount = async (props = {}) => act(async () => {
  root.render(<ChakraProvider value={system}><CvJobAiPanel profileId="test-cv"
    applicationContext={{ job_description: "Use Python for APIs." }}
    cvData={{ experience: [{ highlights: ["Built Python APIs."] }] }}
    selectedModel="test-model" {...props} /></ChakraProvider>);
});
const click = async (label) => act(async () => {
  const button = [...host.querySelectorAll("button")].find((item) => item.textContent === label);
  expect(button).toBeDefined();
  button.click();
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
  await mount({ cvData: { experience: [{ highlights: ["Built Go APIs."] }] }, onResumeTextChange });
  expect(host.textContent).toContain("Result out of date");
  expect(api.checkCvRequirements).toHaveBeenCalledTimes(1);
  expect(onResumeTextChange).not.toHaveBeenCalled();
});

it("names missing job description and CV without making a request", async () => {
  await mount({ applicationContext: {}, cvData: {} });
  expect(host.textContent).toContain("Add job description and CV content before checking requirements.");
  const button = [...host.querySelectorAll("button")].find((item) => item.textContent === "Check requirements");
  expect(button.disabled).toBe(true);
  expect(api.checkCvRequirements).not.toHaveBeenCalled();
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

it("locates source lines correctly when a job description contains emoji", async () => {
  api.checkCvRequirements.mockResolvedValue({ requirements: [{
    requirement: "Python", status: "supported", job_quote: "Use Python for APIs.",
    cv_quote: "Built Python APIs.", job_start: 2, job_end: 22, cv_start: 0, cv_end: 18,
  }] });
  await mount({ applicationContext: { job_description: "\u{1F9EA}\nUse Python for APIs." } });
  await click("Check requirements");
  expect(host.textContent).toContain("Job description \u00b7 line 2");
});
