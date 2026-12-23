import { useRef, useState } from "react";
import { renderCvFromTemplate } from "../api/llm";

export default function usePdfPreviewRender({
  pdfRenderRequest, cvReview, previewSourceId, pdfPreviewUrl,
  pendingPreviewSaveCount, requestVersionRef, setPdfPreviewUrl, setPendingPreviewSaveCount
}) {
  const inFlightRef = useRef(null);
  const [rendered, setRendered] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const activeProfileId = cvReview?.canonical?.profile_id || cvReview?.initialProfileId || "default";
  const validSource = cvReview && pdfRenderRequest && (!previewSourceId || previewSourceId === activeProfileId);
  const fingerprint = validSource ? JSON.stringify([activeProfileId, pdfRenderRequest]) : "";
  const previewIsStale = Boolean(pdfPreviewUrl) && fingerprint !== rendered?.fingerprint;
  const currentAttempt = attempt?.version === requestVersionRef.current ? attempt : null;
  const isPdfGenerating = Boolean(currentAttempt?.loading);
  const pdfError = currentAttempt?.error || "";

  const handleUpdatePdfPreview = async () => {
    if (!validSource) return;
    if (inFlightRef.current === requestVersionRef.current) return;

    const requestVersion = ++requestVersionRef.current;
    const includedSaves = pendingPreviewSaveCount;
    inFlightRef.current = requestVersion;
    setAttempt({ version: requestVersion, loading: true });
    try {
      const { blob, filename } = await renderCvFromTemplate(pdfRenderRequest);
      if (requestVersion !== requestVersionRef.current) return;
      setPdfPreviewUrl(URL.createObjectURL(blob));
      setRendered({ fingerprint, filename });
      setAttempt(null);
      // Only acknowledge saves included at request time; later saves stay pending.
      setPendingPreviewSaveCount((count) => Math.max(0, count - includedSaves));
    } catch (err) {
      if (requestVersion === requestVersionRef.current) {
        setAttempt({
          version: requestVersion,
          error: err instanceof Error ? err.message : "Could not update the PDF preview. Please retry."
        });
      }
    } finally {
      if (inFlightRef.current === requestVersion) inFlightRef.current = null;
    }
  };

  const handleDownloadPdf = () => {
    if (!pdfPreviewUrl || previewIsStale || isPdfGenerating || pdfError) return;
    const link = document.createElement("a");
    link.href = pdfPreviewUrl;
    link.download = rendered.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return { handleUpdatePdfPreview, handleDownloadPdf, previewIsStale, isPdfGenerating, pdfError };
}
