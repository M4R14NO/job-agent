import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ChakraProvider } from "@chakra-ui/react";
import { system } from "../../theme";
import CreateCvView from "../CreateCvView";
import JobSearchCreateCvWorkflowView from "../workflows/JobSearchCreateCvWorkflowView";
import CvDraftWizard, { buildParseCvCanonicalPayload } from "./CvDraftWizard";

const render = (element) => renderToStaticMarkup(createElement(ChakraProvider, { value: system }, element));

describe("buildParseCvCanonicalPayload", () => {
  it("keeps job context optional when fields are empty", () => {
    const payload = buildParseCvCanonicalPayload({
      resumeText: "Senior engineer with 8 years of experience",
      selectedModel: "model-a",
      lmTimeout: 120,
      cvOutputLanguage: "english",
      applicationContext: {
        job_title: "",
        company: "",
        job_description: "",
        job_url: "",
      },
    });

    expect(payload.resume_text).toBe("Senior engineer with 8 years of experience");
    expect(payload.model).toBe("model-a");
    expect(payload.output_language).toBe("english");
    expect(payload.job_title).toBeUndefined();
    expect(payload.company).toBeUndefined();
    expect(payload.job_description).toBeUndefined();
    expect(payload.job_url).toBeUndefined();
  });

  it("passes through provided manual job context values", () => {
    const payload = buildParseCvCanonicalPayload({
      resumeText: "Backend developer",
      selectedModel: "model-b",
      lmTimeout: 90,
      cvOutputLanguage: "german",
      applicationContext: {
        job_title: "Senior Backend Engineer",
        company: "Acme GmbH",
        job_description: "Build APIs and improve reliability",
        job_url: "https://jobs.example.com/123",
      },
    });

    expect(payload.job_title).toBe("Senior Backend Engineer");
    expect(payload.company).toBe("Acme GmbH");
    expect(payload.job_description).toContain("Build APIs");
    expect(payload.job_url).toBe("https://jobs.example.com/123");
  });
});

describe("CV wizard model availability", () => {
  it.each([false, true])("shows a model error in review (branch mode: %s)", (branchReviewMode) => {
    const markup = render(createElement(CvDraftWizard, {
      initialStep: "review",
      resumeText: "Example CV",
      selectedModel: "",
      modelError: "AI model unavailable",
      branchReviewMode,
    }));

    expect(markup).toContain("AI model unavailable");
    expect(markup).not.toContain("Select a model to generate the CV draft");
    expect(markup).not.toContain("<select");
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>.*(?:Let AI write CV|Adapt CV to new job)/);
  });

  it.each([false, true])("enables the AI action with a configured model (branch mode: %s)", (branchReviewMode) => {
    const markup = render(createElement(CvDraftWizard, {
      initialStep: "review",
      resumeText: "Example CV",
      selectedModel: "gemma-4-31B-it",
      branchReviewMode,
    }));

    const action = markup.match(/<button[^>]*class="[^"]*primary cv-step-next[^"]*"[^>]*>/);
    expect(action).not.toBeNull();
    expect(action[0]).not.toContain("disabled");
  });

  it("renders the standalone create flow without a model selector", () => {
    const markup = render(createElement(CreateCvView, {
      viewModel: {
        isNewbieCreateMode: true,
        resumeText: "Example CV",
        applicationContext: {},
        selectedModel: "gemma-4-31B-it",
        resolveTemplateThemeColor: () => "#000000",
      },
    }));

    expect(markup).toContain("1/5 · Template");
    expect(markup).not.toContain('id="model"');
  });

  it("names the job-detail creation action like the standalone entry", () => {
    const markup = render(createElement(JobSearchCreateCvWorkflowView, {
      viewModel: { selectedJob: { title: "Engineer" }, showActionsPanel: true,
        showJobCvEntryPanel: true, isJobCvChoiceStep: true }
    }));
    expect(markup).toContain(">Create CV</button>");
  });

  it.each([false, true])("renders the W1 wizard (branch review: %s)", (branchReviewMode) => {
    const markup = render(createElement(JobSearchCreateCvWorkflowView, {
      viewModel: {
        selectedJob: { title: "Engineer", company: "Example" },
        showActionsPanel: true,
        showJobCvEntryPanel: true,
        isJobCvCreateStep: !branchReviewMode,
        isJobCvBranchReviewStep: branchReviewMode,
        resumeText: "Example CV",
        applicationContext: {},
        selectedModel: "gemma-4-31B-it",
        resolveTemplateThemeColor: () => "#000000",
      },
    }));

    expect(markup).toContain(branchReviewMode ? "5/5 · Review" : "1/5 · Template");
    if (branchReviewMode) expect(markup).toContain("Adapt CV to new job");
    expect(markup).not.toContain('id="model"');
  });
});
