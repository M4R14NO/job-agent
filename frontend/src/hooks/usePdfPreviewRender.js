import { useRef } from "react";
import { renderCvFromTemplate } from "../api/llm";

export default function usePdfPreviewRender({
  pdfRenderRequest, cvReview, previewSourceId, pdfFingerprint,
  pendingPreviewSaveCount, requestVersionRef, setPdfPreviewUrl,
  setIsPdfGenerating, setPdfError, setRenderedPdfFingerprint, setPendingPreviewSaveCount
}) {
  const inFlightRef = useRef(null);

  return async () => {
    if (!pdfRenderRequest || !cvReview) return;
    const activeProfileId = cvReview.canonical?.profile_id || cvReview.initialProfileId || "default";
    if (previewSourceId && previewSourceId !== activeProfileId) return;
    if (inFlightRef.current === requestVersionRef.current) return;

    const requestVersion = ++requestVersionRef.current;
    const includedSaves = pendingPreviewSaveCount;
    inFlightRef.current = requestVersion;
    setIsPdfGenerating(true);
    setPdfError(null);
    try {
      const { blob } = await renderCvFromTemplate(pdfRenderRequest);
      if (requestVersion !== requestVersionRef.current) return;
      setPdfPreviewUrl(URL.createObjectURL(blob));
      setRenderedPdfFingerprint(pdfFingerprint);
      // Only acknowledge saves included at request time; later saves stay pending.
      setPendingPreviewSaveCount((count) => Math.max(0, count - includedSaves));
    } catch (err) {
      if (requestVersion === requestVersionRef.current) {
        setPdfError({
          profileId: activeProfileId,
          message: err instanceof Error ? err.message : "Could not update the PDF preview. Please retry."
        });
      }
    } finally {
      if (inFlightRef.current === requestVersion) inFlightRef.current = null;
      if (requestVersion === requestVersionRef.current) setIsPdfGenerating(false);
    }
  };
}
