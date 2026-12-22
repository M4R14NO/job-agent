import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import useCvProfilesController from "./useCvProfilesController";
import { getCvProfile, listCvProfiles, saveCvProfile } from "../api/llm";

vi.mock("../api/llm", () => ({
  getCvProfile: vi.fn(),
  listCvProfiles: vi.fn(),
  saveCvProfile: vi.fn(),
  deleteCvProfile: vi.fn(),
  previewCvMapping: vi.fn(),
  renderCvFromTemplate: vi.fn()
}));

const controller = (options) => {
  let result;
  function Harness() {
    result = useCvProfilesController({
      setCvProfiles: vi.fn(),
      setSelectedProfileId: vi.fn(),
      ...options
    });
    return null;
  }
  renderToStaticMarkup(<Harness />);
  return result;
};

describe("saved CV copies", () => {
  beforeEach(() => vi.clearAllMocks());
  it("duplicates the selected persisted document under an unused ID without changing its source", async () => {
    const source = { profile_id: "engineer", revision: 3, data: { summary: "Original" }, audit: { output_language: "german" } };
    getCvProfile.mockResolvedValue(source);
    listCvProfiles.mockResolvedValue({ profiles: [source, { profile_id: "engineer-v2" }] });
    saveCvProfile.mockImplementation(async (id, payload) => ({ ...payload, revision: 1 }));
    await controller().handleDuplicateProfile(source);
    expect(saveCvProfile).toHaveBeenCalledWith("engineer-v3", expect.objectContaining({
      profile_id: "engineer-v3", revision: 0, parent_profile_id: "engineer",
      data: { summary: "Original" }, audit: { output_language: "german" }
    }));
    expect(source).toEqual({ profile_id: "engineer", revision: 3, data: { summary: "Original" }, audit: { output_language: "german" } });
  });
  it("reports a failed copy instead of adding a success-shaped document", async () => {
    const setCvProfiles = vi.fn();
    const setCvEntryError = vi.fn();
    getCvProfile.mockResolvedValue({ profile_id: "engineer", revision: 1, data: {} });
    listCvProfiles.mockResolvedValue({ profiles: [{ profile_id: "engineer" }] });
    saveCvProfile.mockRejectedValue(new Error("Save unavailable"));
    await controller({ setCvProfiles, setCvEntryError }).handleDuplicateProfile({ profile_id: "engineer" });
    expect(setCvEntryError).toHaveBeenLastCalledWith("Save unavailable");
    expect(setCvProfiles).not.toHaveBeenCalled();
  });
});
