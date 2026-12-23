import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ChakraProvider } from "@chakra-ui/react";
import { system } from "../theme";
import App from "../App";
import CvReviewWorkspace from "./CvReviewWorkspace";
import CreateCvView from "./CreateCvView";
import JobSearchCreateCvWorkflowView from "./workflows/JobSearchCreateCvWorkflowView";
import CvDraftWizard from "./cvNewbie/CvDraftWizard";
import CvNewbieFlow from "./cvNewbie/CvNewbieFlow";
import CvReview from "./CvReview";
import CvDesignControls from "./CvDesignControls";

const render = (element) => renderToStaticMarkup(<ChakraProvider value={system}>{element}</ChakraProvider>);
const workspace = (props) => render(<CvReviewWorkspace profileId="example-cv" onSave={() => {}} {...props} />);

describe("shared review workspace", () => {
  it("offers explicit suggestions for editable summary and highlight passages in the shared content editor", () => {
    const markup = render(<CvReview workspaceMode templateId="awesomecv" model="test-model" canonical={{
      profile_id: "suggestion-cv",
      data: { summary: "Software engineer.", experience: [{
        title: "Engineer", bullets: [{ text: "Built reliable APIs." }]
      }] }
    }} />);
    expect(markup).toContain('aria-label="AI suggestion · Summary"');
    expect(markup).toContain('aria-label="AI suggestion · Experience · Role 1"');
    expect(markup).toContain("Suggest wording");
  });
  it("shows named template previews and non-color-only palette selection", () => {
    const markup = render(<CvDesignControls templateId="hipstercv" themeColor="#27745a"
      onTemplateIdChange={() => {}} onThemeColorChange={() => {}} />);
    expect(markup).toMatch(/aria-pressed="true"[^>]*>[\s\S]*?HipsterCV/);
    expect(markup).toContain('aria-label="Design preview for AwesomeCV, awesomecv, #27745A');
    expect(markup).toContain('aria-label="Design preview for HipsterCV, hipstercv, #27745A');
    expect(markup.match(/data-color="#27745A"/g)).toHaveLength(2);
    expect(markup).toContain("Selected");
    expect(markup).toMatch(/aria-label="Green #27745A" aria-pressed="true"/);
    expect(markup).toMatch(/aria-label="Red #C0392B" aria-pressed="false"/);
    expect(markup).toContain("Selected: Green #27745A");
    expect(markup).toContain('aria-label="Theme color"');
    const custom = render(<CvDesignControls templateId="awesomecv" themeColor="#123456"
      onThemeColorChange={() => {}} />);
    expect(custom).toContain("Selected: Custom #123456");
    expect(custom).toContain('class="cv-color-custom" data-selected="true"');
    expect(custom).not.toContain('aria-pressed="true"');
  });

  it.each(["awesomecv", "hipstercv"])("resets only supported design fields of active %s", (templateId) => {
    const context = {
      theme_color: "#123456", show_profile_image: false, header_text_align: "left",
      header_title_size: "huge", header_subtitle_size: "large",
      company: "Example", job_description: "Build services", profile_image: "/photo.png"
    };
    const colors = { awesomecv: "#123456", hipstercv: "#27745A" };
    const onTemplateIdChange = vi.fn();
    const controls = CvDesignControls({
      templateId, onTemplateIdChange,
      onThemeColorChange: (color) => { context.theme_color = color; colors[templateId] = color; },
      onShowProfileImageChange: (show) => { context.show_profile_image = show; },
      onHipsterHeaderAlignChange: (align) => { context.header_text_align = align; },
      onHipsterHeaderTitleSizeChange: (size) => { context.header_title_size = size; },
      onHipsterHeaderSubtitleSizeChange: (size) => { context.header_subtitle_size = size; }
    });
    const reset = controls.props.children.find((child) => child?.props?.className === "cv-design-reset");
    reset.props.onClick();
    expect(context).toEqual({
      theme_color: templateId === "awesomecv" ? "#C0392B" : "#496E8C",
      show_profile_image: true,
      header_text_align: templateId === "hipstercv" ? "right" : "left",
      header_title_size: templateId === "hipstercv" ? "Huge" : "huge",
      header_subtitle_size: templateId === "hipstercv" ? "Large" : "large",
      company: "Example", job_description: "Build services", profile_image: "/photo.png"
    });
    expect(colors[templateId === "awesomecv" ? "hipstercv" : "awesomecv"])
      .toBe(templateId === "awesomecv" ? "#27745A" : "#123456");
    expect(onTemplateIdChange).not.toHaveBeenCalled();
  });

  it("hides unsupported design settings and disables selections during rendering", () => {
    const callbacks = {
      onTemplateIdChange: () => {}, onThemeColorChange: () => {}, onShowProfileImageChange: () => {},
      onHipsterHeaderAlignChange: () => {}, onHipsterHeaderTitleSizeChange: () => {}
    };
    const unsupported = render(<CvDesignControls templateId="unknown" {...callbacks} />);
    expect(unsupported).not.toContain("Accent color");
    expect(unsupported).not.toContain("Show photo");
    expect(unsupported).not.toContain("Typography");
    expect(unsupported).not.toContain("Reset to template defaults");
    const disabled = render(<CvDesignControls templateId="hipstercv" disabled {...callbacks} />);
    expect(disabled).toContain("Typography");
    expect(disabled).toMatch(/<button[^>]*disabled=""[^>]*>[\s\S]*?HipsterCV/);
    expect(disabled).toMatch(/<button[^>]*class="[^"]*cv-design-reset[^"]*"[^>]*disabled=""/);
  });
  it("offers adding and accessible ordering without duplicating supported sections", () => {
    const markup = render(<CvReview workspaceMode templateId="hipstercv" canonical={{
      profile_id: "sections-cv",
      sidebar_section_order: ["summary", "summary", "languages"],
      main_section_order: ["education", "experience"],
      data: { summary: "Engineer" }
    }} />);
    expect(markup).toContain("Add section");
    expect(markup).toContain("Organize sections");
    expect(markup).toContain('aria-label="Move Summary down"');
    expect(markup).toContain('aria-label="Move Education up"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain("Sections stay in their template column");
    expect(markup).toContain("Personal information");
    expect(markup).toContain("Fixed");
    expect(markup.match(/data-section-key="summary"/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Add Interests section"');
    expect(markup).not.toContain('aria-label="Add Summary section"');
  });
  it("keeps saved AwesomeCV order and content while offering only missing supported sections", () => {
    const markup = render(<CvReview workspaceMode templateId="awesomecv" canonical={{
      profile_id: "ordered-cv",
      section_order: ["education", "summary", "education", "unsupported"],
      data: { summary: "Reliable services", education: [{ degree: "MSc" }], interests: [{ name: "Hiking" }] }
    }} />);
    expect(markup.indexOf('data-section-key="education"')).toBeLessThan(markup.indexOf('data-section-key="summary"'));
    expect(markup.match(/data-section-key="education"/g)).toHaveLength(1);
    expect(markup).not.toContain('data-section-key="unsupported"');
    expect(markup).toMatch(/aria-label="Move Education up" disabled=""/);
    expect(markup).toMatch(/aria-label="Move Summary down" disabled=""/);
    expect(markup).toContain('aria-label="Add Interests section"');
    expect(markup).not.toContain('aria-label="Add Education section"');
    expect(markup).toContain('value="MSc"');
    expect(markup).toContain("Reliable services");
    expect(markup).not.toContain("All sections &amp; order");
  });
  it("offers compact section navigation and counts before mapping is ready", () => {
    const markup = render(<CvReview workspaceMode templateId="awesomecv" canonical={{
      profile_id: "compact-cv",
      data: {
        first_name: "Alex", last_name: "Rivers",
        experience: [{ title: "Engineer" }, { title: "Lead" }],
        education: [{ degree: "MSc" }]
      }
    }} />);
    expect(markup).toContain('aria-label="Jump to section"');
    expect(markup.match(/>Jump to section/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Section tools"');
    expect(markup).toContain("Collapse all");
    expect(markup).toMatch(/aria-label="Experience, 2 entries"[^>]*aria-expanded="false"/);
    expect(markup).not.toContain("Alex Rivers");
    expect(markup).toContain('aria-controls=');
    expect(markup).toContain('class="workspace-section-body" hidden=""');
    expect(markup).toContain('value="Engineer"');
    expect(markup).toContain('value="Lead"');
    expect(markup).not.toContain("Preparing editable sections...");
  });
  it("keeps optional contact values mounted behind a closed Additional details disclosure", () => {
    const markup = render(<CvReview workspaceMode templateId="awesomecv" canonical={{
      profile_id: "compact-cv",
      data: { first_name: "Alex", phone: "+49 123", location: "Berlin" }
    }} />);
    const start = markup.indexOf('<details class="personal-additional-details');
    const details = markup.slice(start, markup.indexOf("</details>", start));
    expect(details).toContain("Additional details");
    expect(details).not.toContain('open=""');
    expect(details).toContain('value="+49 123"');
    expect(details).toContain('value="Berlin"');
    expect(details).not.toContain('disabled=""');
  });
  it("includes both HipsterCV columns in the compact section navigation", () => {
    const markup = render(<CvReview workspaceMode templateId="hipstercv" canonical={{
      profile_id: "compact-hipster",
      sidebar_section_order: ["languages", "summary"],
      main_section_order: ["education", "experience"],
      data: { languages: [{ name: "English" }], education: [{ degree: "MSc" }] }
    }} />);
    expect(markup).toContain('<option value="contact">Contact heading</option>');
    expect(markup).toContain('aria-label="Contact heading actions"');
    expect(markup).not.toContain('aria-label="Hide Contact heading in PDF"');
    expect(markup).toContain('aria-label="Languages, 1 entry"');
    expect(markup).toContain('aria-label="Education, 1 entry"');
    expect(markup).toContain('value="English"');
    expect(markup).toContain('value="MSc"');
  });
  it("shows the current title and five direct step targets without opening a menu", () => {
    const markup = render(<CvNewbieFlow
      step="resume"
      stepOrder={["template", "language", "resume", "job", "review"]}
      stepLabelMap={{ template: "Template", language: "Language", resume: "CV text", job: "Job context", review: "Edit CV" }}
      canAdvanceFromStep={() => true}
      resumeText="Alex Rivers"
      reviewContent={() => null}
    />);
    expect(markup).toContain("3/5 · CV text");
    const steps = markup.match(/<nav aria-label="CV creation steps".*?<\/nav>/s)?.[0];
    expect(steps.match(/<button/g)).toHaveLength(5);
    expect(steps.match(/aria-current="step"/g)).toHaveLength(1);
    expect(steps).toMatch(/<button[^>]*aria-label="3 · CV text"[^>]*aria-current="step"/);
    expect(markup).toContain("Next");
  });
  it("keeps the step strip above the review document toolbar", () => {
    const markup = render(<CvNewbieFlow
      step="review"
      stepOrder={["template", "language", "resume", "job", "review"]}
      stepLabelMap={{ template: "Template", language: "Language", resume: "CV text", job: "Job context", review: "Edit CV" }}
      canAdvanceFromStep={() => true}
      hasDraft
      reviewContent={({ wizardHeader }) => <CvReviewWorkspace profileId="example-cv" wizardHeader={wizardHeader} />}
    />);
    expect(markup).toContain("5/5 · Edit CV");
    expect(markup).toContain('aria-label="CV creation steps"');
    expect(markup).toContain("Job context");
    const header = markup.slice(markup.indexOf("<header"), markup.indexOf("</header>"));
    expect(header).toContain("Back");
  });

  it("points an empty review back to CV text only when the input is missing", () => {
    const review = (resumeText) => render(<CvNewbieFlow
      step="review" stepOrder={["template", "language", "resume", "job", "review"]}
      stepLabelMap={{ review: "Review" }} resumeText={resumeText}
      canAdvanceFromStep={() => true}
      reviewContent={({ wizardHeader }) => <CvReviewWorkspace wizardHeader={wizardHeader} />}
    />);
    expect(review("  ")).toContain("Add CV text in step 3");
    expect(review("Example")).not.toContain("Add CV text in step 3");
  });

  it("shows generation status only while busy and exposes failures beside the retry action", () => {
    const review = (props) => render(<CvNewbieFlow
      step="review" stepOrder={["review"]} stepLabelMap={{ review: "Edit CV" }}
      canAdvanceFromStep={() => true} reviewActionLabel="Adapt CV to new job"
      hasDraft branchReviewMode
      reviewContent={({ wizardHeader }) => <CvReviewWorkspace profileId="example-cv" wizardHeader={wizardHeader} />}
      {...props}
    />);
    const generating = review({ isGeneratingDraft: true, reviewActionDisabled: true });
    expect(generating).toContain("Generating CV... The AI request can take a few moments.");
    expect(generating).toContain('aria-busy="true"');
    const failed = review({ draftError: "AI service unavailable" });
    expect(failed).toContain('role="alert"');
    expect(failed).toContain('AI service unavailable Retry using &quot;Adapt CV to new job&quot;.');
    expect(failed).not.toContain("cv-review-progress-track");
    expect(review({})).not.toContain("cv-review-progress-track");
  });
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
    expect(markup).toContain("Create CV");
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
    expect(markup).toContain("Create CV");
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
    expect(markup).toContain("Edit");
    expect(markup).toContain("Add a job description");
    expect(markup).not.toContain("Open cover letter");
    expect(markup).not.toContain("Check requirements");
    expect(markup).toContain("Original CV text");
    expect(markup).toContain("Advanced AI settings");
    const copyButton = markup.split("<button").find((part) => part.includes("Create tailored copy"));
    expect(copyButton).toMatch(/^[^>]*disabled=""/);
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
    expect(markup).toContain("Which job is this CV for?");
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

  it("blocks both downloads until a stale preview is updated and explains successful saves", () => {
    const markup = workspace({
      pdfUrl: "blob:older", previewIsStale: true, pendingPreviewSaveCount: 2,
      onDownload: () => {}, onUpdatePreview: () => {}, saveState: { status: "saved", savedRevision: 4 }
    });
    const downloads = markup.match(/<button\b[^>]*>(?:(?!<\/button>).)*Download PDF<\/button>/g);
    expect(downloads).toHaveLength(2);
    downloads.forEach((button) => expect(button).toContain('disabled=""'));
    expect(markup).toContain("Update preview before downloading");
    expect(markup).toContain("2 saves since preview");
    expect(markup).toContain("Last saved: version 4");
  });

  it("can show an up-to-date preview while content still needs saving", () => {
    const markup = workspace({
      pdfUrl: "blob:example",
      previewIsStale: false,
      pendingPreviewSaveCount: 1,
      saveState: { status: "pending", canSave: true, hasChanges: true }
    });
    expect(markup).toContain("Unsaved changes");
    expect(markup).toContain("Preview up to date");
    expect(markup).not.toContain("Preview out of date");
    expect(markup).not.toContain("save since preview");
    expect(markup).toContain("Download PDF uses the current preview");
  });

  it("requires a preview before download and exposes PDF errors", () => {
    const markup = workspace({
      saveState: { status: "saved", canSave: false },
      pdfError: "PDF rendering failed"
    });
    expect(markup).toContain("Retry preview");
    expect(markup).toContain("Retry preview before downloading");
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Download PDF<\/button>/);
    expect(markup).toContain("PDF rendering failed");
    expect(markup).toContain('aria-label="Workspace view"');
  });

  it("keeps preview status, retry and zoom together inside the PDF pane", () => {
    const markup = workspace({
      pdfUrl: "blob:example",
      pdfError: "PDF rendering failed",
      pendingPreviewSaveCount: 2,
      preview: ({ toolbar }) => <div>{toolbar()}</div>
    });
    expect(markup).not.toContain("cv-workspace-preview-bar");
    expect(markup).toContain('aria-label="PDF preview toolbar"');
    expect(markup).toContain("Retry preview");
    expect(markup).toContain('aria-label="Zoom options"');
    expect(markup).toContain('aria-label="Zoom in"');
    expect(markup.indexOf('aria-label="PDF preview"'))
      .toBeLessThan(markup.indexOf('aria-label="PDF preview toolbar"'));
  });

  it("starts with Content on the left and keeps Design outside the PDF pane", () => {
    const markup = workspace({
      children: <input aria-label="CV input" defaultValue="Alex" />,
      design: <select aria-label="Template"><option>AwesomeCV</option></select>,
      preview: ({ toolbar }) => <div>{toolbar()}</div>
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

  it("places the photo upload and a visual switch in Design, not before the content fields", () => {
    const markup = manage({
      cvReview: { canonical: profile, templateId: "awesomecv" },
      onShowProfileImageChange: () => {},
      onUploadProfileImage: () => {},
      onClearProfileImage: () => {}
    });
    const designStart = markup.indexOf('aria-labelledby="', markup.indexOf('-design-panel" class='));
    const upload = markup.indexOf('aria-label="Upload profile image"');
    expect(upload).toBeGreaterThan(designStart);
    expect(upload).toBeLessThan(markup.indexOf('aria-label="PDF preview"'));
    expect(markup).toContain('role="switch"');
    expect(markup).toContain("cv-photo-switch-track");
    expect(markup.slice(markup.indexOf('-content-panel" class='), designStart)).not.toContain('type="file"');
    expect(markup).not.toContain("<h2>Content</h2>");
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
    expect(markup).toContain("5/5 · Review");
    expect(markup).toContain('aria-label="CV creation steps"');
    expect(markup).toMatch(/class="[^"]*secondary cv-step-next[^"]*"/);
    expect(markup).not.toContain("Generating...");
  });
});
