// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { ChakraProvider } from "@chakra-ui/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { system } from "../theme";
import CvReview from "./CvReview";
import CvIdModal from "./CvIdModal";

let host, root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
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
