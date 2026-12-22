import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import useW1CvWorkflowStateMachine from "./useW1CvWorkflowStateMachine";

describe("starting a fresh CV session", () => {
  it("clears the previous document and job before entering standalone creation", () => {
    const setters = Object.fromEntries([
      "setSelectedProfileId", "setNewProfileId", "setResumeText", "setCvReview",
      "setApplicationContext", "setLoadedProfileSnapshot", "setIsDraftProfileActive",
      "setDraftProfileId", "setSelectedJob", "setActiveView"
    ].map((name) => [name, vi.fn()]));
    const clearDraft = vi.fn();
    let workflow;
    function Harness() {
      workflow = useW1CvWorkflowStateMachine({
        ...setters,
        selectedJob: { title: "Old job", company: "Old company" },
        emptyApplicationContext: { company: "", job_title: "", job_description: "" },
        createEmptyLoadedProfileSnapshot: () => ({ profile_id: "", revision: 0 }),
        clearCreatePreviewStateRef: { current: clearDraft }
      });
      return null;
    }
    renderToStaticMarkup(<Harness />);
    workflow.handleStartStandaloneCv();
    expect(clearDraft).toHaveBeenCalledOnce();
    expect(setters.setCvReview).toHaveBeenLastCalledWith(null);
    expect(setters.setSelectedProfileId).toHaveBeenLastCalledWith("");
    expect(setters.setNewProfileId).toHaveBeenLastCalledWith("");
    expect(setters.setResumeText).toHaveBeenLastCalledWith("");
    expect(setters.setDraftProfileId).toHaveBeenLastCalledWith("");
    expect(setters.setIsDraftProfileActive).toHaveBeenLastCalledWith(false);
    expect(setters.setApplicationContext).toHaveBeenLastCalledWith(expect.objectContaining({
      company: "", job_title: "", job_description: "", application_status: "", application_date: "", job_url: ""
    }));
    expect(setters.setLoadedProfileSnapshot).toHaveBeenLastCalledWith({ profile_id: "", revision: 0 });
    expect(setters.setSelectedJob).toHaveBeenLastCalledWith(null);
    expect(setters.setActiveView).toHaveBeenLastCalledWith("create");
  });
});
