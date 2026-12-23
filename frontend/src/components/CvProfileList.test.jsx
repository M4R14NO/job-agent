// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { ChakraProvider } from "@chakra-ui/react";
import { system } from "../theme";
import CvProfileList from "./CvProfileList";
import CvEntry from "./CvEntry";
import Applications from "./Applications";
import * as api from "../api/llm";
import useProfileWorkflowController from "../hooks/useProfileWorkflowController";

const render = (props) => renderToStaticMarkup(
  <ChakraProvider value={system}>
    <CvProfileList profiles={[]} selectedIds={new Set()} setSelectedIds={() => {}} {...props} />
  </ChakraProvider>
);

describe("My CVs document list", () => {
  it("edits only the chosen version, retries failures and refreshes stale revisions without resubmitting", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    const profiles = Array.from({ length: 7 }, (_, i) => ({
      profile_id: `version-${i}`, revision: 3, job_url: "https://example.org/job",
      application_date: "2026-12-03", application_status: "applied", data: { summary: `Text ${i}` }
    }));
    const selected = profiles[4];
    const reload = vi.fn();
    const open = vi.fn();
    const put = vi.spyOn(api, "saveCvProfile").mockRejectedValueOnce(new Error("Offline"))
      .mockRejectedValueOnce(Object.assign(new Error("Stale"), { status: 409 }));
    function Library() {
      const [items, setItems] = useState(profiles);
      const { handleApplicationStatus } = useProfileWorkflowController({
        profileState: { cvDraftState: {}, loadedProfileSnapshot: {}, applicationContext: {} },
        actions: { upsertCvProfileInList: saved => setItems(items.map(p => p.profile_id === saved.profile_id ? saved : p)) }
      });
      return <Applications profiles={items} onOpen={open} onSaveStatus={handleApplicationStatus}
        onRetry={() => { reload(); setItems(items.map(p => ({ ...p, revision: 4 }))); }} />;
    }
    const click = selector => act(async () => container.querySelector(selector).click());
    const choose = async () => {
      await click('[aria-label="Edit status for version-4"]');
      expect(container.querySelector("form strong").textContent).toContain("version-4");
      await act(async () => {
        const select = container.querySelector("form select");
        select.value = "";
        select.dispatchEvent(new Event("change", { bubbles: true }));
      });
    };
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.body.append(container);
    try {
      await act(async () => root.render(<ChakraProvider value={system}><Library /></ChakraProvider>));
      expect(container.textContent).not.toContain("version-4");
      await click("li > button:last-of-type");
      expect(container.querySelectorAll('[aria-label^="Open CV"]')).toHaveLength(7);
      await click('[aria-label="Open CV version-4"]');
      expect(open).toHaveBeenCalledWith(selected);
      await choose();
      await click('form button[type="button"]');
      expect(put).not.toHaveBeenCalled();
      await choose();
      await click('button[type="submit"]');
      expect(container.querySelector('[role="alert"]').textContent).toContain("Offline");
      expect(container.querySelector("form select").value).toBe("");
      await click('button[type="submit"]');
      expect(reload).toHaveBeenCalledOnce();
      expect(container.querySelector('[role="alert"]').textContent).toContain("changed elsewhere");
      expect(container.querySelector("form")).toBeNull();
      let finish;
      put.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
      await choose();
      await click('button[type="submit"]');
      await click('button[type="submit"]');
      expect(put).toHaveBeenCalledTimes(3);
      const payload = { ...selected, revision: 4, application_status: null };
      expect(put).toHaveBeenLastCalledWith(selected.profile_id, payload);
      await act(async () => finish({ ...payload, revision: 5, updated_at: "2026-12-04" }));
      expect(container.querySelector("li > button").textContent).toContain("Not set");
    } finally {
      put.mockRestore();
      await act(async () => root.unmount());
      container.remove();
      delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    }
  });

  it("protects a dirty single CV and removes a saved status from the active filter", async () => {
    const rootNode = document.createElement("div");
    const root = createRoot(rootNode);
    const profile = { profile_id: "one", company: "Example", application_status: "applied" };
    const save = vi.fn();
    const show = (dirtyId, item = profile) => act(async () => root.render(
      <ChakraProvider value={system}>
        <Applications profiles={[item]} dirtyId={dirtyId} onSaveStatus={save} />
      </ChakraProvider>
    ));
    const click = selector => act(async () => rootNode.querySelector(selector).click());
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    document.body.append(rootNode);
    try {
      await show("one");
      await click(".cv-application-toolbar button");
      await act(async () => {
        const filter = rootNode.querySelector("select");
        filter.value = "applied";
        filter.dispatchEvent(new Event("change", { bubbles: true }));
      });
      await click("li > button");
      expect(rootNode.querySelector("form select").disabled).toBe(true);
      expect(rootNode.textContent).toContain("Save your editor changes");
      await show(null);
      await act(async () => {
        const select = rootNode.querySelector("form select");
        select.value = "offer";
        select.dispatchEvent(new Event("change", { bubbles: true }));
      });
      await click('button[type="submit"]');
      expect(save).toHaveBeenCalledWith(profile, "offer");
      await show(null, { ...profile, application_status: "offer" });
      expect(rootNode.textContent).toContain("0 applications");
      expect(rootNode.textContent).toContain("No matching applications");
    } finally {
      await act(async () => root.unmount());
      rootNode.remove();
      delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    }
  });

  it("combines inclusive application filters, resets them and distinguishes missing data from load failures", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    const profiles = [
      { profile_id: "one", application_status: "applied", application_date: "2026-12-03" },
      { profile_id: "two", application_status: "offer", application_date: "2026-12-03" },
      { profile_id: "three", application_status: "applied", application_date: "2026-12-04" },
      { profile_id: "four", company: "Example", application_date: "2026-02-30" }
    ];
    const show = (cvProfiles, profilesError) => act(async () => root.render(
      <ChakraProvider value={system}>
        <CvEntry cvProfiles={cvProfiles} applicationContext={{}} profilesError={profilesError} />
      </ChakraProvider>
    ));
    const button = (name) => [...container.querySelectorAll("button")].find((item) => item.textContent === name);
    const results = () => container.querySelector('[aria-label="Applications"]');
    const change = (field, value) => act(async () => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value").set.call(field, value);
      field.dispatchEvent(new Event("change", { bubbles: true }));
    });
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    try {
      await show(profiles);
      await act(async () => button("Applications").click());
      expect(results().textContent).toContain("—");
      expect(results().textContent).toContain("Not set");
      await act(async () => button("Filters").click());
      await change(results().querySelector("select"), "applied");
      const [from, to] = results().querySelectorAll("input");
      await change(from, "2026-12-03");
      await change(to, "2026-12-03");
      expect(results().querySelectorAll("li")).toHaveLength(1);
      expect(results().querySelector("li [aria-label*='one']")).not.toBeNull();
      await change(from, "2026-12-02");
      await change(to, "2026-12-02");
      expect(results().textContent).toContain("No matching applications");
      await act(async () => button("Reset").click());
      expect(results().querySelectorAll("li")).toHaveLength(4);
      await show([]);
      expect(results().textContent).toContain("No applications yet");
      await show([], "Offline");
      expect(results().querySelector('[role="alert"]').textContent).toContain("Offline");
      expect(results().textContent).not.toContain("No applications yet");
    } finally {
      await act(async () => root.unmount());
      delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    }
  });
  it("opens related CVs outside results without including them in bulk selection", async () => {
    const base = { profile_id: "base" };
    const copy = { profile_id: "copy", parent_profile_id: "base" };
    const followUp = { profile_id: "follow-up", parent_profile_id: "copy" };
    const container = document.createElement("div");
    const root = createRoot(container);
    const onOpen = vi.fn();
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    try {
      await act(async () => root.render(
        <ChakraProvider value={system}>
          <CvProfileList profiles={[base, copy, followUp, { profile_id: "sibling", parent_profile_id: "base" }]} selectedIds={new Set()}
            setSelectedIds={() => {}} onOpen={onOpen} />
        </ChakraProvider>
      ));
      const toggle = container.querySelector(".cv-library-collapse");
      await act(async () => container.querySelector('[aria-label="Hide copies of copy"]').click());
      expect(container.querySelector('[data-profile-id="follow-up"]')).toBeNull();
      expect(container.querySelector('[data-profile-id="sibling"]')).not.toBeNull();
      expect(container.textContent).toContain("Select all (3)");
      await act(async () => toggle.click());
      expect(container.querySelectorAll("li")).toHaveLength(1);
      expect(container.textContent).toContain("Select all (1)");
      const search = container.querySelector('input[type="search"]');
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(search, "copy");
        search.dispatchEvent(new Event("input", { bubbles: true }));
      });
      expect(container.querySelectorAll("li")).toHaveLength(4);
      expect(container.querySelectorAll("li input")).toHaveLength(1);
      expect(container.querySelector("li input").getAttribute("aria-label")).toBe("Select profile copy");
      const related = container.querySelector(".cv-library-selection button");
      await act(async () => related.click());
      expect(container.querySelectorAll("li")).toHaveLength(1);
      expect(container.textContent).toContain("Copy of base");
      await act(async () => related.click());
      await act(async () => container.querySelector('[aria-label="Open CV base"]').click());
      expect(onOpen).toHaveBeenLastCalledWith(base);
      await act(async () => container.querySelector('[aria-label="Open CV follow-up"]').click());
      expect(onOpen).toHaveBeenLastCalledWith(followUp);
    } finally {
      await act(async () => root.unmount());
      delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    }
  });
  it("shows explicit origins and direct copies without revealing unavailable or inferred origins", () => {
    const markup = render({ profiles: [
      { profile_id: "base" },
      { profile_id: "copy", parent_profile_id: "base" },
      { profile_id: "follow-up", parent_profile_id: "copy", updated_at: "2026-12-23T12:00:00Z" },
      { profile_id: "sibling", parent_profile_id: "base" },
      { profile_id: "legacy-v2" },
      { profile_id: "orphan", parent_profile_id: "private-origin", lineage_root_profile_id: "private-root" }
    ] });
    const container = document.createElement("div");
    container.innerHTML = markup;
    const rows = [...container.querySelectorAll("li")];
    expect(rows.map((row) => row.dataset.profileId)).toEqual(["base", "copy", "follow-up", "sibling", "legacy-v2", "orphan"]);
    expect(rows[0].textContent).toContain("Starting CV");
    expect(rows[1].textContent).toContain("Copy of base");
    expect(rows[1].parentElement.parentElement).toBe(rows[0]);
    expect(rows[2].parentElement.parentElement).toBe(rows[1]);
    expect(rows[2].textContent).toContain("Copy of copy");
    expect(rows[2].textContent).toContain("Updated 23 Dec 2026");
    expect(rows[3].parentElement).toBe(rows[1].parentElement);
    expect(markup).not.toContain("private-origin");
    expect(markup).not.toContain("private-root");
    expect(markup).not.toContain("Based on");
    expect(markup).toContain('aria-label="Open CV legacy-v2"');
    expect(markup).toContain('aria-label="Open CV orphan"');
  });
  it("keeps cyclic imports finite and groups a recently edited copy before unrelated CVs", () => {
    const markup = render({ profiles: [
      { profile_id: "unrelated", updated_at: "2026-02-01" },
      { profile_id: "a", parent_profile_id: "b" },
      { profile_id: "b", parent_profile_id: "a" },
      { profile_id: "source" },
      { profile_id: "latest", parent_profile_id: "source", updated_at: "2026-03-01" }
    ] });
    const container = document.createElement("div");
    container.innerHTML = markup;
    expect([...container.querySelectorAll("li")].map((row) => row.dataset.profileId))
      .toEqual(["source", "latest", "unrelated", "a", "b"]);
  });
  it("binds lazy design previews and saved colors to each document, including after design updates", () => {
    const profiles = [
      { profile_id: "blue", template_id: "hipstercv", theme_color: "#123abc" },
      { profile_id: "red", template_id: "awesomecv", theme_color: "#ff0000" },
      { profile_id: "unknown", template_id: "unsupported" }
    ];
    const markup = render({ profiles });
    expect(markup).toContain('aria-label="Design preview for blue');
    expect(markup).toContain('data-color="#123ABC"');
    expect(markup).toContain('src="/template-previews/preview-hipstercv.png"');
    expect(markup).toContain('loading="lazy"');
    expect(markup).toContain('aria-label="No design preview for unknown"');
    expect(markup).toContain('aria-label="Open CV unknown"');
    const updated = render({ profiles: [{ ...profiles[0], template_id: "awesomecv", theme_color: "#ff0000" }] });
    expect(updated).toContain('data-color="#FF0000"');
    expect(updated).toContain('src="/template-previews/preview-awesomecv.png"');
    expect(updated).not.toContain("preview-hipstercv.png");
  });
  it("uses the editor color normalization and template defaults for imported CV designs", () => {
    expect(render({ profiles: [{ profile_id: "imported", template_id: "hipstercv", theme_color: " 123abc " }] }))
      .toContain('data-color="#123ABC"');
    expect(render({ profiles: [{ profile_id: "invalid", template_id: "awesomecv", theme_color: "not-a-color" }] }))
      .toContain('data-color="#C0392B"');
  });
  it("distinguishes an empty library from a retryable loading failure", () => {
    expect(render({})).toContain("No CVs yet.");
    const failed = render({ error: "Service unavailable", onRetry: () => {} });
    expect(failed).toContain('role="alert"');
    expect(failed).toContain("Service unavailable");
    expect(failed).toContain("Retry loading CVs");
    expect(failed).not.toContain("No CVs yet.");
    const loading = render({ loading: true });
    expect(loading).toContain("Loading CVs...");
    expect(loading).not.toContain("No CVs yet.");
  });
  it("orders documents by last edit and exposes language, status and actions for each document ID", () => {
    const markup = render({
      profiles: [
        { profile_id: "older-cv", template_id: "awesomecv", updated_at: "2026-01-01", audit: { output_language: "german" } },
        { profile_id: "recent-cv", company: "Example", job_title: "Engineer", application_status: "applied",
          template_id: "hipstercv", updated_at: "2026-02-01", audit: { output_language: "english" } }
      ],
      onDownload: () => {},
      onDuplicate: () => {},
      onTailor: () => {}
    });
    expect(markup.indexOf('aria-label="Open CV recent-cv"')).toBeLessThan(markup.indexOf('aria-label="Open CV older-cv"'));
    expect(markup).toContain("English");
    expect(markup).toContain("German");
    expect(markup).not.toContain("Base CV");
    expect(markup).toContain("applied");
    expect(markup).toContain('aria-label="Filter CVs by status"');
    expect(markup).toContain('aria-label="Actions for recent-cv"');
    expect(markup).toContain('aria-label="Actions for older-cv"');
    expect(markup).toContain("Download PDF");
    expect(markup).toContain("Duplicate");
    expect(markup).toContain("Tailor to job");
  });
});
