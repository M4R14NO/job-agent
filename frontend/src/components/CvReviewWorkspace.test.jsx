import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ChakraProvider } from "@chakra-ui/react";
import { system } from "../theme";
import App from "../App";
import CvReviewWorkspace from "./CvReviewWorkspace";
import CreateCvView from "./CreateCvView";
import JobSearchCreateCvWorkflowView from "./workflows/JobSearchCreateCvWorkflowView";
import CvDraftWizard from "./cvNewbie/CvDraftWizard";

const render = (element) => renderToStaticMarkup(<ChakraProvider value={system}>{element}</ChakraProvider>);
const workspace = (props) => render(<CvReviewWorkspace profileId="example-cv" onSave={() => {}} {...props} />);

describe("shared review workspace", () => {
  it("identifies the document and exposes only supplied navigation actions in its compact header", () => {
    const markup = workspace({
      outputLanguage: "german",
      onOutputLanguageChange: () => {},
      onBack: () => {},
      onNew: () => {},
      profiles: [{ profile_id: "another-cv" }],
      onSwitch: () => {},
      saveState: { status: "pending", canSave: true }
    });
    expect(markup).toContain('aria-label="Switch CV"');
    expect(markup).toContain('aria-label="CV actions"');
    expect(markup).toContain('aria-label="Output language"');
    expect(markup).toContain("another-cv");
    expect(markup).toContain("New CV");
    expect(markup).not.toContain("Rename CV");
    expect(markup).not.toContain("Your CV");
  });
  const profile = { profile_id: "saved-cv", data: {}, revision: 2 };
  const manage = (props) => render(<CreateCvView viewModel={{
    cvProfiles: [profile],
    selectedProfileId: profile.profile_id,
    applicationContext: {},
    resumeText: "",
    resolveTemplateThemeColor: () => "#000000",
    ...props
  }} />);

  it("shows the library, not an empty editor, before a listed CV has been opened", () => {
    const markup = manage();
    expect(markup).toContain('aria-label="Search CVs"');
    expect(markup).toContain('aria-label="Open CV saved-cv"');
    expect(markup).toContain("New CV");
    expect(markup).not.toContain('aria-label="CV workspace"');
    expect(markup).not.toContain("Rendered CV");
  });

  it("keeps target-job editing and protected tailoring in the shared workspace", () => {
    const markup = manage({
      cvReview: { canonical: profile, templateId: "awesomecv" },
      applicationContext: { job_title: "AI Engineer", company: "Example", application_status: "applied" },
      onApplicationContextChange: () => {},
      onRemapProfileCvText: () => {},
      resumeText: "Original CV",
      selectedModel: "fixture-model",
      saveState: { status: "pending", canSave: true, hasChanges: true }
    });

    expect(markup).toContain('aria-label="CV workspace"');
    expect(markup).toContain("Switch CV");
    expect(markup).toContain("Unsaved changes");
    expect(markup).toContain("Download PDF");
    expect(markup).toMatch(/role="tab"[^>]*>Job &amp; AI/);
    expect(markup).toContain("AI Engineer");
    expect(markup).toContain("Applied");
    expect(markup).toContain('aria-label="Job description"');
    expect(markup).toContain("Original CV text");
    expect(markup).toContain("Advanced AI settings");
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Create tailored copy/);
    expect(markup).not.toContain("Tailor CV with AI");
  });

  it("offers local zoom and fit controls only when there is a PDF", () => {
    const cvReview = { canonical: profile, templateId: "awesomecv" };
    expect(manage({ cvReview })).not.toContain('aria-label="Zoom in"');
    const preview = manage({ cvReview, pdfPreviewUrl: "blob:preview" });
    expect(preview).toContain('aria-label="Zoom in"');
    expect(preview).toContain('aria-label="Zoom out"');
    expect(preview).toContain('aria-label="Fit to width"');
  });

  it("offers adding a description or choosing a saved job without a target job", () => {
    const markup = manage({
      cvReview: { canonical: profile, templateId: "awesomecv" },
      onApplicationContextChange: () => {}
    });
    expect(markup).toContain("No job linked to this CV.");
    expect(markup).toContain("Add job description");
    expect(markup).toContain("Select a saved job");
  });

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
    expect(markup).toContain("Retry preview");
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*title="Update the preview to enable PDF download"/);
    expect(markup).toContain("PDF rendering failed");
    expect(markup).toContain('aria-label="Workspace view"');
  });

  it("keeps preview status, retry and zoom together inside the PDF pane", () => {
    const markup = workspace({
      pdfUrl: "blob:example",
      pdfError: "PDF rendering failed",
      pendingPreviewSaveCount: 2,
      preview: ({ toolbar }) => <div>{toolbar}</div>
    });
    expect(markup).not.toContain("cv-workspace-preview-bar");
    expect(markup).toContain('aria-label="PDF preview toolbar"');
    expect(markup).toContain("Retry preview");
    expect(markup).toContain("2");
    expect(markup).toContain('aria-label="Zoom options"');
    expect(markup).toContain('aria-label="Zoom in"');
    expect(markup.indexOf('aria-label="PDF preview"'))
      .toBeLessThan(markup.indexOf('aria-label="PDF preview toolbar"'));
  });

  it("starts with Content on the left and keeps Design outside the PDF pane", () => {
    const markup = workspace({
      children: <input aria-label="CV input" defaultValue="Alex" />,
      design: <select aria-label="Template"><option>AwesomeCV</option></select>,
      preview: ({ toolbar }) => <div>{toolbar}</div>
    });
    expect(markup).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*>Content/);
    expect(markup).toMatch(/role="tab"[^>]*aria-selected="false"[^>]*>Design/);
    expect(markup.indexOf('aria-label="CV input"')).toBeLessThan(markup.indexOf('aria-label="PDF preview"'));
    expect(markup.indexOf('aria-label="Template"')).toBeLessThan(markup.indexOf('aria-label="PDF preview"'));
    expect(markup).toMatch(/role="separator"[^>]*tabindex="0"/);
    expect(markup).toContain('aria-valuenow="45"');
  });

  it("offers only supported template settings in Design, never in the PDF pane", () => {
    const markup = manage({
      cvReview: { canonical: profile, templateId: "awesomecv" },
      onTemplateIdChange: () => {},
      onThemeColorChange: () => {},
      onHipsterHeaderAlignChange: () => {}
    });
    expect(markup).toContain('aria-label="Template"');
    expect(markup).not.toContain('aria-label="Text align"');
    expect(markup.slice(markup.indexOf('aria-label="PDF preview"'))).not.toContain('aria-label="Template"');
    expect(manage({
      cvReview: { canonical: profile, templateId: "hipstercv" },
      onHipsterHeaderAlignChange: () => {}
    })).toContain('aria-label="Text align"');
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
