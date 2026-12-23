// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import * as api from "../api/llm";
import CvSectionSuggestion from "./CvSectionSuggestion";

vi.mock("../api/llm", () => ({ suggestCvSection: vi.fn() }));
let host, root;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.resetAllMocks();
});
const mount = async (props = {}) => act(async () => {
  root.render(<CvSectionSuggestion documentId="cv-a" section="Summary"
    text="Experienced software engineer working with automation."
    model="test-model" {...props} />);
});
const click = async (label) => act(async () => {
  const button = [...host.querySelectorAll("button")].find((item) => item.textContent === label);
  expect(button).toBeDefined();
  button.click();
});

it("requests explicitly, shows original, suggestion and reason, and changes text only on acceptance", async () => {
  const onAccept = vi.fn();
  api.suggestCvSection.mockResolvedValue({
    suggestion: "Software engineer working with automation.", reason: "Removes redundant wording.",
  });
  await mount({ onAccept });
  expect(api.suggestCvSection).not.toHaveBeenCalled();
  await click("Suggest wording");
  expect(host.textContent).toContain("Experienced software engineer");
  expect(host.textContent).toContain("Software engineer working with automation.");
  expect(host.textContent).toContain("Removes redundant wording.");
  expect(onAccept).not.toHaveBeenCalled();
  await click("Accept");
  expect(onAccept).toHaveBeenCalledExactlyOnceWith("Software engineer working with automation.");
  expect(host.textContent).not.toContain("Removes redundant wording.");
});

  const result = { suggestion: "Software engineer working with automation.", reason: "Tighter wording." };
  const input = async (value) => act(async () => {
    const textarea = host.querySelector("textarea");
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(textarea, value);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  });

  it("lets the user edit long text before confirmation or reject without changing the CV", async () => {
    const onAccept = vi.fn();
    api.suggestCvSection.mockResolvedValue(result);
    await mount({ onAccept });
    await click("Suggest wording");
    await click("Edit");
    const edited = "Software engineer working with automation.\n".repeat(80);
    await input(edited);
    expect(onAccept).not.toHaveBeenCalled();
    await click("Confirm edited text");
    expect(onAccept).toHaveBeenCalledExactlyOnceWith(edited);
    onAccept.mockClear();
    await click("Suggest wording");
    await click("Edit");
    await input("Unconfirmed text");
    await click("Reject");
    expect(onAccept).not.toHaveBeenCalled();
    expect(host.querySelector("textarea")).toBeNull();
  });

  it("disables stale acceptance even when the original text is restored, then retries against current text", async () => {
    const onAccept = vi.fn();
    api.suggestCvSection.mockResolvedValue(result);
    await mount({ onAccept });
    await click("Suggest wording");
    await mount({ onAccept, text: "Changed by the user." });
    await mount({ onAccept });
    expect(host.querySelector('[role="alert"]').textContent).toContain("out of date");
    await click("Accept");
    expect(onAccept).not.toHaveBeenCalled();
    await click("Retry suggestion");
    await click("Accept");
    expect(onAccept).toHaveBeenCalledExactlyOnceWith(result.suggestion);
  });

  it.each(["edit", "switch", "cancel"])("ignores a delayed response after %s without changing any CV", async (action) => {
    let resolve;
    const onAccept = vi.fn();
    api.suggestCvSection.mockReturnValue(new Promise((done) => { resolve = done; }));
    await mount({ onAccept });
    await click("Suggest wording");
    if (action === "edit") await mount({ onAccept, text: "My newer wording." });
    if (action === "switch") await mount({ onAccept, documentId: "cv-b" });
    if (action === "cancel") await click("Cancel suggestion");
    await act(async () => resolve(result));
    expect(host.textContent).not.toContain(result.reason);
    expect(onAccept).not.toHaveBeenCalled();
    if (action === "edit") expect(host.textContent).toContain("section changed");
  });

  it("reports failure and retries without applying text automatically", async () => {
    const onAccept = vi.fn();
    api.suggestCvSection.mockRejectedValueOnce(new Error("Service unavailable"))
      .mockResolvedValueOnce(result);
    await mount({ onAccept });
    await click("Suggest wording");
    expect(host.querySelector('[role="alert"]').textContent).toContain("Service unavailable");
    await click("Retry suggestion");
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(onAccept).not.toHaveBeenCalled();
    await click("Reject");
    expect(onAccept).not.toHaveBeenCalled();
  });
