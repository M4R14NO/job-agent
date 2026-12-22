import { useEffect, useRef, useState } from "react";
import { IconButton } from "@chakra-ui/react";
import { Minus, Plus, MoveHorizontal } from "lucide-react";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

export default function PdfPreview({ url, zoom: controlledZoom, showZoomControls = true, isUpdating = false, isStale = false }) {
  const pages = useRef(null);
  const [localZoom, setZoom] = useState(100);
  const zoom = controlledZoom ?? localZoom;
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let disposed = false;
    let task;
    async function loadPdf() {
      const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
      if (disposed) return;
      GlobalWorkerOptions.workerSrc = workerUrl;
      const assets = `${import.meta.env.BASE_URL}pdfjs/`;
      task = getDocument({
        url,
        cMapUrl: `${assets}cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `${assets}standard_fonts/`,
        wasmUrl: `${assets}wasm/`
      });
      const loaded = await task.promise;
      if (!disposed) setPdf(loaded);
    }

    loadPdf().catch((err) => {
      if (!disposed) setError(err.message);
    });
    return () => {
      disposed = true;
      task?.destroy();
    };
  }, [url]);

  useEffect(() => {
    if (!pdf) return;
    const container = pages.current;
    let timer;
    let renderTask;
    let generation = 0;
    let previousWidth = 0;
    let previousDensity = 0;

    async function renderPages(width, current) {
      setError("");
      for (let number = 1; number <= pdf.numPages; number++) {
        const page = await pdf.getPage(number);
        if (current !== generation) return;
        const base = page.getViewport({ scale: 1 });
        // Match physical pixels, bounding memory for wide panels at high zoom.
        const pixels = Math.min(Math.round(width * window.devicePixelRatio), 3000);
        const viewport = page.getViewport({ scale: pixels / base.width });
        const canvas = document.createElement("canvas");
        canvas.width = pixels;
        canvas.height = Math.round(viewport.height);
        canvas.setAttribute("aria-label", `Page ${number} of ${pdf.numPages}`);
        renderTask = page.render({ canvas, viewport });
        await renderTask.promise;
        if (current !== generation) return;
        const previous = container.children[number - 1];
        if (previous) previous.replaceWith(canvas);
        else container.append(canvas);
        setLoading(false);
      }
    }

    const scheduleRender = () => {
      const width = container.clientWidth;
      if (!width || (width === previousWidth && previousDensity === window.devicePixelRatio)) return;
      const scroller = container.parentElement;
      if (previousWidth) {
        const ratio = width / previousWidth;
        const halfWidth = scroller.clientWidth / 2;
        scroller.scrollLeft = (scroller.scrollLeft + halfWidth) * ratio - halfWidth;
        scroller.scrollTop *= ratio;
      }
      previousWidth = width;
      previousDensity = window.devicePixelRatio;
      const current = ++generation;
      renderTask?.cancel();
      clearTimeout(timer);
      timer = setTimeout(() => {
        renderPages(width, current).catch((err) => {
          if (current === generation) setError(err.message);
        });
      }, 80);
    };
    const observer = new ResizeObserver(scheduleRender);
    observer.observe(container);
    window.addEventListener("resize", scheduleRender);
    return () => {
      generation++;
      observer.disconnect();
      window.removeEventListener("resize", scheduleRender);
      clearTimeout(timer);
      renderTask?.cancel();
    };
  }, [pdf]);

  return (
    <div className={`pdf-preview-viewer${showZoomControls ? "" : " pdf-preview-viewer-local"}`}>
      {showZoomControls && <div className="pdf-zoom" role="group" aria-label="PDF zoom">
        <IconButton size="xs" variant="ghost" aria-label="Zoom out" title="Zoom out"
          disabled={zoom <= 50} onClick={() => setZoom(zoom - 25)}><Minus /></IconButton>
        <output aria-label="Zoom relative to page width">{zoom}%</output>
        <IconButton size="xs" variant="ghost" aria-label="Zoom in" title="Zoom in"
          disabled={zoom >= 300} onClick={() => setZoom(zoom + 25)}><Plus /></IconButton>
        <IconButton size="xs" variant="ghost" aria-label="Fit to width" title="Fit to width"
          onClick={() => setZoom(100)}><MoveHorizontal /></IconButton>
      </div>}
      <div className="pdf-preview-pages" aria-label="CV PDF preview" role="region" tabIndex={0}
        aria-busy={isUpdating} data-stale={isStale || undefined}>
        {error ? (
          <p role="alert" className="error">Could not display the PDF. Try updating the preview or downloading the file. {error}</p>
        ) : loading ? <p role="status" className="helper">Loading PDF...</p> : null}
        <div ref={pages} style={{ width: `${zoom}%`, marginInline: "auto" }} />
      </div>
    </div>
  );
}
