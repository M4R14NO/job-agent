// @vitest-environment jsdom
import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import useCreateCvWorkflowController from "./useCreateCvWorkflowController";
import { saveCvProfile } from "../api/llm";

vi.mock("../api/llm", () => ({ saveCvProfile: vi.fn() }));

it("saves a confirmed return to original wording after a successful passage save", async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const canonical = { profile_id: "passage-cv", revision: 1, data: { summary: "Original wording." } };
  const cvReview = { canonical, templateId: "awesomecv" };
  saveCvProfile.mockImplementation(async (id, payload) => ({ ...payload, profile_id: id, revision: payload.revision + 1 }));
  function Harness() {
    const [draft, setDraft] = useState({
      isDirty: false, sourceProfileId: canonical.profile_id, revision: 1,
      payload: { profile_id: canonical.profile_id, revision: 1, data: canonical.data },
    });
    const [loaded, setLoaded] = useState({ revision: 1 });
    const [count, setCount] = useState(0);
    const controller = useCreateCvWorkflowController({
      isCreateWorkflowMode: true, isManagingProfiles: false, cvReview,
      cvDraftState: draft, setCvDraftState: setDraft, cvTemplateId: "awesomecv",
      loadedProfileSnapshot: loaded, setLoadedProfileSnapshot: setLoaded,
      applicationContext: {}, resumeText: "", normalizeHexColor: (value, fallback) => value || fallback,
      mergeProfileImageIntoData: (data) => data, buildApplicationContextDiff: () => ({ hasChanges: false }),
      setPendingPreviewSaveCount: setCount, upsertCvProfileInList: () => {},
      contextSnapshotFromProfile: (saved) => ({ revision: saved.revision }),
    });
    useEffect(() => { controller.syncAutosaveSnapshotFromCurrentPayload(); }, []);
    const confirm = (summary, isDirty) => setDraft((previous) => ({
      ...previous, isDirty, payload: { ...previous.payload, data: { summary } },
    }));
    return <>
      <button onClick={() => confirm("Confirmed suggested wording.", true)}>Accept suggestion</button>
      <button onClick={() => confirm("Original wording.", false)}>Confirm original wording</button>
      <button disabled={!controller.saveState.canSave} onClick={controller.autosaveProfile}>Save changes</button>
      <p>{controller.saveState.status} · {count} successful saves</p>
    </>;
  }
  const host = document.createElement("div");
  const root = createRoot(host);
  const click = async (label) => act(async () => [...host.querySelectorAll("button")].find((button) => button.textContent === label).click());
  try {
    await act(async () => root.render(<Harness />));
    await click("Accept suggestion");
    await click("Save changes");
    expect(saveCvProfile).toHaveBeenCalledTimes(1);
    await click("Confirm original wording");
    expect(host.textContent).toContain("pending");
    await click("Save changes");
    expect(saveCvProfile).toHaveBeenCalledTimes(2);
    expect(saveCvProfile.mock.calls[1][1].data.summary).toBe("Original wording.");
    expect(host.textContent).toContain("2 successful saves");
  } finally {
    await act(async () => root.unmount());
    vi.resetAllMocks();
  }
});
