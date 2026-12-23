// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { ChakraProvider } from "@chakra-ui/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { system } from "../theme";
import PdfPreview from "./PdfPreview";

const { getDocument } = vi.hoisted(() => ({ getDocument: vi.fn() }));
vi.mock("pdfjs-dist", () => ({ getDocument, GlobalWorkerOptions: {} }));

let host, root;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  getDocument.mockReturnValue({ promise: Promise.resolve({ numPages: 2 }), destroy: vi.fn() });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
const button = (name) => host.querySelector(`button[aria-label="${name}"]`);
const mount = async (props) => act(async () => {
  root.render(<ChakraProvider value={system}><PdfPreview {...props} /></ChakraProvider>);
});
const click = async (name) => act(() => button(name).click());

it("opens the existing PDF without reloading and restores inline zoom, scroll and focus on close", async () => {
  await mount({
    url: "/two-pages.pdf", zoom: 125, showZoomControls: false, isStale: true,
    renderToolbar: ({ fullscreenButton }) => <div role="group" aria-label="PDF preview toolbar">
      <button>Update preview</button>{fullscreenButton}
    </div>
  });
  expect(button("Open PDF fullscreen").closest('[aria-label="PDF preview toolbar"]')).not.toBeNull();
  const scroller = host.querySelector(".pdf-preview-pages");
  scroller.scrollTop = 140;
  await click("Open PDF fullscreen");
  expect(host.querySelector("dialog").open).toBe(true);
  expect(host.textContent).toContain("Preview out of date");
  expect(host.textContent).toContain("1 / 2");
  expect(button("Next page").disabled).toBe(false);
  await click("Zoom in");
  expect(host.textContent).toContain("150%");
  await click("Close fullscreen");
  expect(host.querySelector("dialog").open).toBe(false);
  expect(host.querySelector(".pdf-preview-pages")).toBe(scroller);
  expect(scroller.scrollTop).toBe(140);
  expect(host.querySelector(".pdf-preview-pages > div").style.width).toBe("125%");
  expect(document.activeElement).toBe(button("Open PDF fullscreen"));
  expect(getDocument).toHaveBeenCalledTimes(1);
});

it("closes on Escape's cancel event and confines navigation to available pages", async () => {
  await mount({ url: "/two-pages.pdf" });
  const pages = host.querySelector(".pdf-preview-pages > div");
  const first = document.createElement("canvas");
  const second = document.createElement("canvas");
  pages.append(first, second);
  second.getBoundingClientRect = () => ({ top: 900 });
  await click("Open PDF fullscreen");
  expect(button("Previous page").disabled).toBe(true);
  await click("Next page");
  expect(host.textContent).toContain("2 / 2");
  expect(button("Next page").disabled).toBe(true);
  expect(pages.parentElement.scrollTop).toBe(900);
  await click("Previous page");
  expect(host.textContent).toContain("1 / 2");
  await act(() => host.querySelector("dialog").dispatchEvent(new Event("cancel", { cancelable: true })));
  expect(host.querySelector("dialog").open).toBe(false);
  expect(document.activeElement).toBe(button("Open PDF fullscreen"));
  await click("Open PDF fullscreen");
  await act(() => host.querySelector("dialog").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  expect(host.querySelector("dialog").open).toBe(false);
});

it("explains a missing PDF without opening fullscreen or requesting a document", async () => {
  await mount({});
  expect(host.textContent).toContain("No PDF available. Update the preview to create one.");
  expect(button("Open PDF fullscreen").disabled).toBe(true);
  expect(getDocument).not.toHaveBeenCalled();
});
