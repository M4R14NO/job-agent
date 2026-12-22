import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ChakraProvider } from "@chakra-ui/react";
import { system } from "../theme";
import App from "../App";
import CvReviewWorkspace from "./CvReviewWorkspace";
import JobSearchCreateCvWorkflowView from "./workflows/JobSearchCreateCvWorkflowView";
import CvDraftWizard from "./cvNewbie/CvDraftWizard";

const render = (element) => renderToStaticMarkup(<ChakraProvider value={system}>{element}</ChakraProvider>);
const workspace = (props) => render(<CvReviewWorkspace profileId="example-cv" onSave={() => {}} {...props} />);

describe("shared review workspace", () => {
  it("renders app startup with no active CV or PDF error", () => {
    expect(render(<App />)).toContain("Checking authentication status");
  });

  it("keeps the editor mounted but hidden when navigating away from review", () => {
    const markup = render(<CvDraftWizard
      initialStep="resume"
      resumeText="Example CV"
      selectedModel="fixture-model"
      reviewContent={<input aria-label="Persistent editor" defaultValue="Unsaved content" />}
    />);
    expect(markup).toContain('<div hidden="">');
    expect(markup).toContain('aria-label="Persistent editor"');
    expect(markup).toContain('value="Unsaved content"');
  });

  it("separates save failure from preview status and offers retry without a successful-save badge", () => {
    const markup = workspace({
      pdfUrl: "blob:example",
      previewIsStale: true,
      saveState: { status: "error", canSave: true, hasChanges: true, error: "Storage unavailable" }
    });
    expect(markup).toContain("Retry save");
    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Storage unavailable");
    expect(markup).toContain("Preview out of date");
    expect(markup).not.toContain("save since preview");
    expect(markup).not.toContain("All changes saved");
  });

  it("can show an up-to-date preview while content still needs saving", () => {
    const markup = workspace({
      pdfUrl: "blob:example",
      previewIsStale: false,
      saveState: { status: "pending", canSave: true, hasChanges: true }
    });
    expect(markup).toContain("Unsaved changes");
    expect(markup).toContain("Preview up to date");
    expect(markup).not.toContain("Preview out of date");
  });

  it("requires a preview before download and exposes PDF errors", () => {
    const markup = workspace({
      saveState: { status: "saved", canSave: false },
      pdfError: "PDF rendering failed"
    });
    expect(markup).toContain("Update preview");
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*title="Update the preview to enable PDF download"/);
    expect(markup).toContain("PDF rendering failed");
    expect(markup).toContain('aria-label="Workspace view"');
  });

  it("uses the workspace in W1 branch-review and keeps adaptation a secondary, explicit action", () => {
    const markup = render(<JobSearchCreateCvWorkflowView viewModel={{
      selectedJob: { title: "Engineer", company: "Example" },
      showActionsPanel: true,
      showJobCvEntryPanel: true,
      isJobCvBranchReviewStep: true,
      resumeText: "Example CV",
      applicationContext: {},
      cvReview: { canonical: { profile_id: "example-cv", data: {} }, templateId: "awesomecv" },
      selectedModel: "fixture-model",
      saveState: { status: "saved", canSave: false },
      resolveTemplateThemeColor: () => "#000000"
    }} />);
    expect(markup).toContain('aria-label="CV workspace"');
    expect(markup).toContain("Adapt CV to new job");
    expect(markup).toContain("Download PDF");
    expect(markup).toMatch(/class="secondary cv-step-next"/);
    expect(markup).not.toContain("Generating...");
  });
});
