// @vitest-environment jsdom
import { act, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { renderCvFromTemplate } from "../api/llm";
import usePdfPreviewRender from "./usePdfPreviewRender";

vi.mock("../api/llm", () => ({ renderCvFromTemplate: vi.fn() }));

it("downloads only a matching successful preview, including after edits during render and a failed retry", async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot(document.createElement("div"));
  let preview;
  function Editor({ summary }) {
    const [pdfPreviewUrl, setPdfPreviewUrl] = useState(null);
    preview = usePdfPreviewRender({
      pdfRenderRequest: { payload: { summary } }, cvReview: { canonical: { profile_id: "example" } },
      requestVersionRef: useRef(0), pdfPreviewUrl, setPdfPreviewUrl,
      pendingPreviewSaveCount: 0, setPendingPreviewSaveCount: () => {}
    });
    return null;
  }
  const download = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  vi.stubGlobal("URL", { createObjectURL: vi.fn().mockReturnValueOnce("blob:first").mockReturnValueOnce("blob:second") });
  const result = { blob: new Blob(["pdf"]), filename: "example.pdf" };
  let finish;
  renderCvFromTemplate.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }))
    .mockRejectedValueOnce(new Error("Render failed")).mockResolvedValueOnce(result);
  try {
    await act(async () => root.render(<Editor summary="First" />));
    await act(async () => { preview.handleUpdatePdfPreview(); });
    await act(async () => root.render(<Editor summary="Second" />));
    await act(async () => finish(result));
    expect(preview.previewIsStale).toBe(true);
    preview.handleDownloadPdf();
    await act(async () => preview.handleUpdatePdfPreview());
    expect(preview.pdfError).toBe("Render failed");
    preview.handleDownloadPdf();
    expect(download).not.toHaveBeenCalled();
    await act(async () => preview.handleUpdatePdfPreview());
    expect(preview.previewIsStale).toBe(false);
    preview.handleDownloadPdf();
    expect(download.mock.instances[0]).toMatchObject({ href: "blob:second", download: "example.pdf" });
    expect(renderCvFromTemplate).toHaveBeenCalledTimes(3);
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});
