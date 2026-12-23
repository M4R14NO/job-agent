// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { ChakraProvider } from "@chakra-ui/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { system } from "../theme";
import CvReview from "./CvReview";
import CvIdModal from "./CvIdModal";
import * as api from "../api/llm";

let host, root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("opens one role by content, keeps edits on switch and returns focus on Done", async () => {
  const canonical = { data: { experience: [
    { title: "Lead", organization: "North", period: "2020" },
    { title: "Lead", organization: "South" }
  ] } };
  await act(() => root.render(<ChakraProvider value={system}>
    <CvReview workspaceMode templateId="awesomecv" canonical={canonical} />
  </ChakraProvider>));
  const section = host.querySelector('[aria-label="Experience, 2 entries"]');
  await act(() => section.click());
  const button = (text) => [...section.closest("section").querySelectorAll("button")]
    .find((node) => node.textContent.includes(text));
  expect(button("North")?.textContent).toContain("2020");
  await act(() => button("North").click());
  const title = document.activeElement;
  expect(title.value).toBe("Lead");
  await act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(title, "Director");
    title.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(() => button("South").click());
  expect(title.closest("[hidden]")).not.toBeNull();
  expect(document.activeElement.value).toBe("Lead");
  await act(() => button("North").click());
  expect(document.activeElement.value).toBe("Director");
  await act(() => button("Done").click());
  expect(document.activeElement).toBe(button("North"));
});

it("withdraws the previous PDF input while a new template is being mapped", async () => {
  const preview = vi.fn();
  const mapping = vi.spyOn(api, "previewCvMapping").mockResolvedValue({ payload: { summary: "Original" } });
  const canonical = { data: { summary: "Original" } };
  const show = (templateId) => act(async () => root.render(<ChakraProvider value={system}>
    <CvReview workspaceMode templateId={templateId} canonical={canonical}
      onPreviewPayloadChange={preview} />
  </ChakraProvider>));
  await show("awesomecv");
  expect(preview.mock.lastCall[0].summary).toBe("Original");
  let finish;
  mapping.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await show("hipstercv");
  expect(preview).toHaveBeenLastCalledWith(null);
  await act(async () => finish({ payload: { main_section_order: ["summary"] } }));
  expect(preview.mock.lastCall[0].main_section_order).toEqual(["summary"]);
});

it("keeps mapped suggestions with duplicate roles through moves, removal and adding", async () => {
  const experience = ["North", "South"].map((organization) => ({
    title: "Lead", organization, period: "", location: "", details: ["Built tools"]
  }));
  const canonical = { data: { experience: experience.map(({ organization, title }) => ({
    organization, title, bullets: [{ text: "Built tools" }]
  })) } };
  vi.spyOn(api, "previewCvMapping").mockResolvedValue({ payload: { experience } });
  vi.spyOn(api, "suggestCvSection").mockResolvedValue({ suggestion: "Built APIs", reason: "Specific" });
  const preview = vi.fn();
  await act(async () => root.render(<ChakraProvider value={system}>
    <CvReview workspaceMode templateId="awesomecv" canonical={canonical} model="test" onPreviewPayloadChange={preview} />
  </ChakraProvider>));
  const section = host.querySelector('[aria-label="Experience, 2 entries"]').closest("section");
  const click = async (text) => act(() => [...section.querySelectorAll("button")]
    .find((node) => !node.closest("[hidden]") && (node.textContent.includes(text) || node.ariaLabel === text)).click());
  await click("Experience");
  await click("South");
  await click("Suggest wording");
  await click("Move Lead, 2 of 2 up");
  await click("Accept");
  expect([...section.querySelectorAll("textarea")].map((node) => node.value)).toEqual(["Built APIs", "Built tools"]);
  await click("North");
  await click("Remove");
  await click("Add experience");
  expect(document.activeElement.value).toBe("");
  expect(document.activeElement.labels[0].textContent).toBe("Title");
  expect(section.textContent).toContain("Untitled experience 2");
  expect(section.textContent).not.toContain("North");
  expect(section.querySelector("textarea").value).toBe("Built APIs");
  expect(preview.mock.lastCall[0].experience).toEqual([
    { ...experience[1], details: ["Built APIs"] },
    { organization: "", title: "", location: "", period: "", details: [] }
  ]);
});

it("restores the complete saved order and long details for PDF rendering after a shortened mapping", async () => {
  const experience = ["North", "South", "West", "Central", "East"].map((organization) => ({
    title: "Engineer", organization, bullets: [{ text: "Built tools and documented APIs" }]
  }));
  const mapped = experience.slice(0, 4).map(({ title, organization }) => ({
    title, organization, details: ["Built tools"]
  }));
  vi.spyOn(api, "previewCvMapping").mockResolvedValue({ payload: { experience: mapped } });
  const preview = vi.fn();
  await act(async () => root.render(<ChakraProvider value={system}>
    <CvReview workspaceMode templateId="awesomecv" canonical={{ data: { experience } }} onPreviewPayloadChange={preview} />
  </ChakraProvider>));
  const rows = preview.mock.lastCall[0].experience;
  expect(rows.map((entry) => entry.organization)).toEqual(["North", "South", "West", "Central", "East"]);
  expect(rows[0].details).toEqual(["Built tools and documented APIs"]);
});

it("summarizes awards, certificates, education, volunteering and publications without requiring details", async () => {
  const canonical = { data: {
    awards: [{ title: "Prize", issuer: "Guild" }],
    certificates: [{ title: "Safety", year: "2025" }],
    education: [{ degree: "MSc", institution: "College" }],
    volunteer: [{ role: "Coach", organization: "Club" }],
    publications: [{ title: "Paper", venue: "Journal" }]
  } };
  await act(() => root.render(<ChakraProvider value={system}>
    <CvReview workspaceMode templateId="awesomecv" canonical={canonical} />
  </ChakraProvider>));
  const summaries = [...host.querySelectorAll("button[aria-expanded=false]")].map((button) => button.textContent);
  expect(summaries).toEqual(expect.arrayContaining(["PrizeGuild", "Safety2025", "MScCollege", "CoachClub", "PaperJournal"]));
});

it("labels repeated fields and commits a section rename only on confirmation", async () => {
  const canonical = { profile_id: "example", data: {
    summary: "Engineer", experience: [{ title: "First" }, { title: "Second" }]
  } };
  await act(async () => root.render(<ChakraProvider value={system}>
    <CvReview workspaceMode templateId="awesomecv" canonical={canonical} />
  </ChakraProvider>));
  const roles = [...host.querySelectorAll("input")].filter((input) => ["First", "Second"].includes(input.value));
  expect(roles.map((input) => input.labels[0]?.textContent)).toEqual(["Title", "Title"]);
  const section = host.querySelector('button[aria-label="Summary"]').closest("section");
  const actions = () => section.querySelector("summary[aria-label]");
  expect(section.querySelector('button[aria-label="Summary"]').textContent).toContain("Engineer");
  await act(() => section.querySelector('button[aria-label="Summary"]').click());
  expect(section.querySelector('button[aria-label="Summary"]').textContent).not.toContain("Engineer");
  const visibility = section.querySelector('[aria-label="Hide Summary in PDF"]');
  visibility.scrollIntoView = vi.fn();
  await act(() => visibility.click());
  expect(document.activeElement).toBe(section.querySelector('[aria-label="Show Summary in PDF"]'));
  expect(section.querySelector('[aria-expanded="true"]')).not.toBeNull();
  expect(section.textContent).toContain("Hidden from PDF");
  await act(() => section.querySelector('[aria-label="Show Summary in PDF"]').click());
  await act(() => section.querySelector('button[aria-label="Summary"]').click());
  for (const key of ["Escape", "Enter"]) {
    await act(() => actions().click());
    await act(() => section.querySelector('button[title="Rename section"]').click());
    const input = host.querySelector('[aria-label="Section title"]');
    expect(document.activeElement).toBe(input);
    await act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "Profile");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(host.querySelector('option[value="summary"]').textContent).toBe("Summary");
    await act(() => { input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })); });
    expect(host.querySelector('option[value="summary"]').textContent).toBe(key === "Escape" ? "Summary" : "Profile");
    expect(document.activeElement).toBe(actions());
    expect(section.querySelector('[aria-expanded="false"]')).not.toBeNull();
  }
});

it("focuses the CV name and prevents Escape or backdrop dismissal while saving", async () => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  const onCancel = vi.fn();
  const show = (isBusy) => act(async () => root.render(<CvIdModal isOpen title="Name" value="example"
    onCancel={onCancel} onChange={vi.fn()} isBusy={isBusy} />));
  await show(false);
  const dialog = document.querySelector("dialog");
  expect(document.activeElement).toBe(dialog.querySelector("input"));
  await show(true);
  dialog.click();
  dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
  expect(onCancel).not.toHaveBeenCalled();
  await show(false);
  dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  expect(onCancel).toHaveBeenCalledOnce();
});
