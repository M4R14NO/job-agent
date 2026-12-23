// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { ChakraProvider } from "@chakra-ui/react";
import { system } from "../theme";
import CvProfileList from "./CvProfileList";

const render = (props) => renderToStaticMarkup(
  <ChakraProvider value={system}>
    <CvProfileList profiles={[]} selectedIds={new Set()} setSelectedIds={() => {}} {...props} />
  </ChakraProvider>
);

describe("My CVs document list", () => {
  it("opens origins and copies through the editor callback even when search hides their rows", async () => {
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
          <CvProfileList profiles={[base, copy, followUp]} selectedIds={new Set()}
            setSelectedIds={() => {}} onOpen={onOpen} />
        </ChakraProvider>
      ));
      const search = container.querySelector('input[type="search"]');
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(search, "copy");
        search.dispatchEvent(new Event("input", { bubbles: true }));
      });
      expect(container.querySelector('li[data-profile-id="base"]')).toBeNull();
      const row = container.querySelector('li[data-profile-id="copy"]');
      row.querySelector("details").open = true;
      await act(async () => row.querySelector('[aria-label="Open origin CV base"]').click());
      expect(onOpen).toHaveBeenLastCalledWith(base);
      await act(async () => row.querySelector('[aria-label="Open copy CV follow-up"]').click());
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
      { profile_id: "follow-up", parent_profile_id: "copy" },
      { profile_id: "sibling", parent_profile_id: "base" },
      { profile_id: "legacy-v2" },
      { profile_id: "orphan", parent_profile_id: "private-origin", lineage_root_profile_id: "private-root" }
    ] });
    expect(markup).toContain('aria-label="Open origin CV base"');
    expect(markup).toContain('aria-label="Open origin CV copy"');
    expect(markup).toContain('aria-label="Open copy CV follow-up"');
    expect(markup).toContain('aria-label="Copies of base"');
    expect(markup).not.toContain("private-origin");
    expect(markup).not.toContain("private-root");
    expect(markup).not.toContain("Based on");
    expect(markup).toContain('aria-label="Open CV legacy-v2"');
    expect(markup).toContain('aria-label="Open CV orphan"');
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
    expect(markup).toContain("Base CV");
    expect(markup).toContain('aria-label="Filter CVs by status"');
    expect(markup).toContain('aria-label="Actions for recent-cv"');
    expect(markup).toContain('aria-label="Actions for older-cv"');
    expect(markup).toContain("Download PDF");
    expect(markup).toContain("Duplicate");
    expect(markup).toContain("Tailor to job");
  });
});
