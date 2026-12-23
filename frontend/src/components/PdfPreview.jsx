import { useContext, useEffect, useRef, useState } from "react";
import { PdfPassageHighlight } from "./CvPassageContext";
import { findPdfPassage } from "../workflow/pdfPassage";
import { IconButton } from "@chakra-ui/react";
import { Minus, Plus, MoveHorizontal, Maximize, X, ChevronLeft, ChevronRight } from "lucide-react";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import "./pdf-preview.css";

export default function PdfPreview({ url, zoom: controlledZoom, showZoomControls = true, renderToolbar, isUpdating = false, isStale = false }) {
  const pages = useRef(null);
  const dialog = useRef(null);
  const opener = useRef(null);
  const inlineView = useRef(null);
  const restoreScroll = useRef(null);
  const restoreFocus = useRef(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenZoom, setFullscreenZoom] = useState(100);
  const [pageNumber, setPageNumber] = useState(1);
  const [localZoom, setZoom] = useState(100);
  const inlineZoom = controlledZoom ?? localZoom;
  const zoom = fullscreen ? fullscreenZoom : inlineZoom;
  const changeZoom = fullscreen ? setFullscreenZoom : setZoom;
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const highlight = useContext(PdfPassageHighlight);
  const [highlightMessage, setHighlightMessage] = useState("");

  useEffect(() => {
    setHighlightMessage("");
    if (!pdf || !highlight || isUpdating || isStale) return;
    const container = pages.current;
    let disposed = false;
    let observer;
    let markers = [];
    findPdfPassage(pdf, highlight).then((match) => {
      if (disposed) return;
      if (!match) {
        setHighlightMessage("No unique PDF match for this edit.");
        return;
      }
      const show = () => {
        const sheet = container.children[match.number - 1];
        if (!sheet) return;
        observer?.disconnect();
        markers = match.boxes.map((box) => {
          const marker = document.createElement("mark");
          marker.className = "pdf-passage-highlight";
          Object.assign(marker.style, box);
          sheet.append(marker);
          return marker;
        });
        markers[0].scrollIntoView?.({ block: "nearest" });
        setHighlightMessage(`Edited text highlighted on page ${match.number}.`);
      };
      observer = new MutationObserver(show);
      observer.observe(container, { childList: true });
      show();
    }).catch(() => {
      if (!disposed) setHighlightMessage("Could not locate this edit in the PDF.");
    });
    return () => {
      disposed = true;
      observer?.disconnect();
      markers.forEach((marker) => marker.remove());
    };
  }, [pdf, highlight, isUpdating, isStale]);

  const openFullscreen = () => {
    const scroller = pages.current.parentElement;
    inlineView.current = { top: scroller.scrollTop, left: scroller.scrollLeft, page: pageNumber, overflow: document.body.style.overflow };
    setFullscreenZoom(inlineZoom);
    setFullscreen(true);
    dialog.current.showModal();
    document.body.style.overflow = "hidden";
  };
  const finishFullscreen = () => {
    const previous = inlineView.current;
    if (!previous) return;
    restoreScroll.current = previous;
    pages.current.parentElement.scrollTop = previous.top;
    pages.current.parentElement.scrollLeft = previous.left;
    document.body.style.overflow = previous.overflow;
    inlineView.current = null;
    setPageNumber(previous.page);
    restoreFocus.current = true;
    setFullscreen(false);
    opener.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (fullscreen || !restoreFocus.current) return;
    restoreFocus.current = false;
    opener.current?.focus({ preventScroll: true });
    if (!opener.current?.getBoundingClientRect().width) {
      opener.current?.closest(".cv-workspace")?.querySelector('.cv-workspace-mobile-switch button[aria-pressed="true"]')
        ?.focus({ preventScroll: true });
    }
  }, [fullscreen]);
  useEffect(() => () => {
    if (inlineView.current) document.body.style.overflow = inlineView.current.overflow;
  }, []);
  const updatePageNumber = () => {
    const scroller = pages.current.parentElement;
    const top = scroller.getBoundingClientRect().top;
    const canvases = [...pages.current.children];
    const index = canvases.findIndex((canvas) => canvas.getBoundingClientRect().bottom > top + 20);
    if (index >= 0) setPageNumber(index + 1);
  };
  const goToPage = (number) => {
    const canvas = pages.current.children[number - 1];
    if (!canvas) return;
    const scroller = pages.current.parentElement;
    scroller.scrollTop += canvas.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    setPageNumber(number);
  };

  useEffect(() => {
    if (!url) {
      setLoading(false);
      return;
    }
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
        if (previous) previous.firstElementChild.replaceWith(canvas);
        else {
          const sheet = document.createElement("div");
          sheet.className = "pdf-preview-sheet";
          sheet.append(canvas);
          container.append(sheet);
        }
        setLoading(false);
      }
    }

    const scheduleRender = () => {
      const width = container.clientWidth;
      if (!width || (width === previousWidth && previousDensity === window.devicePixelRatio)) return;
      const scroller = container.parentElement;
      if (restoreScroll.current) {
        scroller.scrollTop = restoreScroll.current.top;
        scroller.scrollLeft = restoreScroll.current.left;
        restoreScroll.current = null;
      } else if (previousWidth) {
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

  const fullscreenButton = (
    <IconButton ref={opener} className="pdf-fullscreen-open" variant="ghost"
        aria-label="Open PDF fullscreen" title={url ? "Open PDF fullscreen" : "Update preview to create a PDF"}
        disabled={!url} onClick={openFullscreen}><Maximize /></IconButton>
  );
  return (
    <div className={`pdf-preview-host${renderToolbar ? " has-toolbar" : ""}`}>
      {renderToolbar?.({ fullscreenButton })}
      <dialog ref={dialog} className="pdf-preview-dialog" role={fullscreen ? "dialog" : "region"}
        aria-label={fullscreen ? "Fullscreen CV PDF" : "CV PDF"}
        onKeyDown={(event) => {
          if (event.key === "Escape" && fullscreen) {
            event.preventDefault();
            dialog.current.close();
          }
        }}
        onClose={finishFullscreen} onCancel={(event) => { event.preventDefault(); dialog.current.close(); }}>
      <div className={`pdf-preview-viewer${showZoomControls || fullscreen ? "" : " pdf-preview-viewer-local"}`}>
      {(!renderToolbar || fullscreen) && <div className="pdf-zoom" role="group" aria-label="PDF zoom">
        {(showZoomControls || fullscreen) && <>
        <IconButton size="xs" variant="ghost" aria-label="Zoom out" title="Zoom out"
          disabled={!url || zoom <= 50} onClick={() => changeZoom(zoom - 25)}><Minus /></IconButton>
        <output aria-label="Zoom relative to page width">{zoom}%</output>
        <IconButton size="xs" variant="ghost" aria-label="Zoom in" title="Zoom in"
          disabled={!url || zoom >= 300} onClick={() => changeZoom(zoom + 25)}><Plus /></IconButton>
        <IconButton size="xs" variant="ghost" aria-label="Fit to width" title="Fit to width"
          disabled={!url} onClick={() => changeZoom(100)}><MoveHorizontal /></IconButton>
        </>}
        {!fullscreen && fullscreenButton}
        {fullscreen && <IconButton variant="ghost" aria-label="Close fullscreen" title="Back to editor"
          onClick={() => dialog.current.close()}><X /></IconButton>}
      </div>}
      {fullscreen && (isStale || isUpdating) && <p className="pdf-fullscreen-status" role="status">
        {isUpdating ? "Updating preview..." : "Preview out of date — close and update the preview to see your latest edits."}
      </p>}
      <div className="pdf-preview-pages" aria-label="CV PDF preview" role="region" tabIndex={0}
        aria-busy={isUpdating || loading} data-stale={isStale || undefined} onScroll={updatePageNumber}>
        {!url ? <p role="status" className="helper">No PDF available. Update the preview to create one.</p> : error ? (
          <p role="alert" className="error">Could not display the PDF. Try updating the preview or downloading the file. {error}</p>
        ) : loading ? <p role="status" className="helper">Loading PDF...</p> : null}
        <div ref={pages} style={{ width: `${zoom}%`, marginInline: "auto" }} />
      </div>
      {pdf && <div className="pdf-page-navigation" role="group" aria-label="PDF pages">
        {highlightMessage && <span role="status" className="pdf-passage-status">{highlightMessage}</span>}
        <IconButton variant="ghost" aria-label="Previous page" disabled={pageNumber <= 1}
          onClick={() => goToPage(pageNumber - 1)}><ChevronLeft /></IconButton>
        <output aria-live="polite" aria-label="Current PDF page">{pageNumber} / {pdf.numPages}</output>
        <IconButton variant="ghost" aria-label="Next page" disabled={pageNumber >= pdf.numPages}
          onClick={() => goToPage(pageNumber + 1)}><ChevronRight /></IconButton>
      </div>}
      </div>
      </dialog>
    </div>
  );
}
