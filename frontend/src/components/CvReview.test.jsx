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
  await act(() => host.querySelector('button[aria-label="Summary"]').click());
  const rename = () => host.querySelector('button[title="Rename section"]');
  for (const key of ["Escape", "Enter"]) {
    await act(() => rename().click());
    const input = host.querySelector('[aria-label="Section title"]');
    expect(document.activeElement).toBe(input);
    await act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "Profile");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(host.querySelector('option[value="summary"]').textContent).toBe("Summary");
    await act(() => { input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })); });
    expect(host.querySelector('option[value="summary"]').textContent).toBe(key === "Escape" ? "Summary" : "Profile");
    expect(document.activeElement).toBe(rename());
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
