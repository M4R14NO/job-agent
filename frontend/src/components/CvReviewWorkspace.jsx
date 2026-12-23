import { useEffect, useId, useRef, useState } from "react";
import { Button, IconButton } from "@chakra-ui/react";
import { ArrowLeft, Check, ChevronDown, Download, FileText, MoreHorizontal, RefreshCw, Save, Minus, Plus, MoveHorizontal } from "lucide-react";
import { CV_OUTPUT_LANGUAGES } from "../constants/outputLanguages";
import "./review-workspace.css";
import CvPassageContext, { CvPassageStatus, PdfPassageHighlight } from "./CvPassageContext";

export default function CvReviewWorkspace({
  profileId,
  jobTitle,
  saveState,
  onSave,
  outputLanguage,
  onOutputLanguageChange,
  onBack,
  backLabel = "My CVs",
  onNew,
  onSwitch,
  profiles = [],
  navigationBusy = false,
  pdfUrl,
  isGenerating,
  onUpdatePreview,
  onDownload,
  pendingPreviewSaveCount = 0,
  previewIsStale = false,
  pdfError,
  design,
  jobAi,
  preview,
  wizardHeader,
  initialEditorTab = "content",
  children
}) {
  const [mobilePane, setMobilePane] = useState("edit");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [editorTab, setEditorTab] = useState(initialEditorTab);
  useEffect(() => {
    setEditorTab(initialEditorTab);
  }, [initialEditorTab]);
  const [editorWidth, setEditorWidth] = useState(45);
  const bodyRef = useRef(null);
  const workspaceRef = useRef(null);
  const dragRef = useRef(null);
  const passageEditor = useRef(null);
  const [highlight, setHighlight] = useState("");
  const id = useId();
  const resize = (value) => setEditorWidth(Math.min(75, Math.max(25, value)));
  const selectTab = (tab, focus = false) => {
    setEditorTab(tab);
    if (focus) document.getElementById(`${id}-${tab}-tab`)?.focus({ preventScroll: true });
  };
  const handleTabKeyDown = (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tabs = ["content", "design", "job-ai"];
    selectTab(event.key === "Home" ? tabs[0] : event.key === "End" ? tabs[2]
      : tabs[(tabs.indexOf(editorTab) + (event.key === "ArrowRight" ? 1 : 2)) % tabs.length], true);
  };
  const hasDraft = Boolean(profileId);
  useEffect(() => {
    if (!saveState?.hasChanges) return undefined;
    const protectUnsavedChanges = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", protectUnsavedChanges);
    return () => window.removeEventListener("beforeunload", protectUnsavedChanges);
  }, [saveState?.hasChanges]);
  useEffect(() => {
    const workspace = workspaceRef.current;
    if (!workspace) return undefined;
    const fitViewport = () => {
      const top = workspace.getBoundingClientRect().top + window.scrollY;
      workspace.style.setProperty("--workspace-top", `${top}px`);
    };
    fitViewport();
    const observer = new ResizeObserver(fitViewport);
    observer.observe(workspace.parentElement);
    window.addEventListener("resize", fitViewport);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fitViewport);
    };
  }, [hasDraft]);
  const isSaving = saveState?.status === "saving";
  const downloadBlocked = !pdfUrl || previewIsStale || isGenerating || Boolean(pdfError);
  const downloadHint = isGenerating ? "Updating preview before download..."
    : !onUpdatePreview && !pdfError && (!pdfUrl || previewIsStale) ? "Preparing CV for preview..."
    : pdfError ? "Retry preview before downloading"
      : !pdfUrl || previewIsStale ? "Update preview before downloading"
        : "Download PDF uses the current preview";
  const saveLabel = {
    saving: saveState?.editedWhileSaving ? "Saving previous edits... New changes unsaved" : "Saving changes...",
    error: "Changes not saved",
    pending: "Unsaved changes",
    saved: "All changes saved",
    unsaved: "Not saved yet"
  }[saveState?.status] || "Checking save status...";
  const previewLabel = isGenerating ? "Updating preview..." : pdfError ? "Preview failed" : !pdfUrl
    ? "Preview not rendered yet" : previewIsStale ? "Preview out of date" : "Preview up to date";
  const zoomControls = <>
    <IconButton variant="ghost" aria-label="Zoom out" disabled={!pdfUrl || zoom <= 50}
      onClick={() => setZoom((value) => value - 25)}><Minus size={16} /></IconButton>
    <output aria-label="Zoom relative to page width">{zoom}%</output>
    <IconButton variant="ghost" aria-label="Zoom in" disabled={!pdfUrl || zoom >= 300}
      onClick={() => setZoom((value) => value + 25)}><Plus size={16} /></IconButton>
    <IconButton variant="ghost" aria-label="Fit to width" disabled={!pdfUrl}
      onClick={() => setZoom(100)}><MoveHorizontal size={16} /></IconButton>
  </>;
  const toolbar = ({ fullscreenButton } = {}) => (
    <div className="pdf-local-toolbar" role="group" aria-label="PDF preview toolbar">
      <div className="pdf-local-update">
        <Button size="sm" variant="outline" onClick={onUpdatePreview} disabled={isGenerating || !onUpdatePreview} aria-busy={isGenerating}>
          <RefreshCw size={16} /> {pdfError ? "Retry preview" : "Update preview"}
        </Button>
        <span role="status" className="cv-workspace-preview-status" data-state={pdfError ? "error" : isGenerating ? "updating" : previewIsStale ? "stale" : "current"}>
          {previewLabel}
        </span>
      </div>
      <div className="pdf-local-controls">
      {pdfUrl && <div className="pdf-local-zoom" role="group" aria-label="PDF zoom">{zoomControls}</div>}
      {pdfUrl && <details className="cv-document-menu pdf-local-zoom-menu">
        <summary aria-label="Zoom options">{zoom}%<ChevronDown size={16} /></summary>
        <div className="cv-document-popover">{zoomControls}</div>
      </details>}
      {fullscreenButton}
      </div>
      {pdfError && <p className="pdf-local-error" role="alert">{pdfError}</p>}
    </div>
  );

  if (!hasDraft) {
    return (
      <section className="cv-workspace-empty" aria-label="CV workspace">
        {wizardHeader && <header className="cv-review-fallback-header">
          {wizardHeader.navigation}{wizardHeader.action}{wizardHeader.status}
        </header>}
        <FileText size={32} aria-hidden="true" />
        <h2>Ready to create your CV</h2>
        <p>{wizardHeader?.needsCvText
          ? "Add CV text in step 3 to generate a draft."
          : "Generate a draft to start editing. You can then review each section and download your PDF."}</p>
      </section>
    );
  }

  return (
    <section ref={workspaceRef} className="cv-workspace" aria-label="CV workspace">
      <header className={`cv-workspace-toolbar${wizardHeader ? " has-wizard" : ""}`}>
        {wizardHeader?.navigation}
        {onBack && !wizardHeader && <Button variant="ghost" size="sm" onClick={onBack} aria-label={backLabel} className="cv-document-back">
          <ArrowLeft size={16} /><span>{backLabel}</span>
        </Button>}
        <details name={`${id}-document-menu`} className="cv-document-switch cv-document-menu">
          <summary aria-label="Switch CV"><span>{profileId}</span><ChevronDown size={16} /></summary>
          <div className="cv-document-popover">
            <strong className="cv-document-full-name">{profileId}</strong>
            {jobTitle && <p>{jobTitle}</p>}
            {onSwitch && profiles.map((profile) => (
              <button key={profile.profile_id} type="button" disabled={navigationBusy || profile.profile_id === profileId}
                onClick={(event) => { event.currentTarget.closest("details").open = false; onSwitch(profile); }}>
                {profile.profile_id === profileId && <Check size={14} />}{profile.profile_id}
              </button>
            ))}
            {onNew && <button type="button" disabled={navigationBusy || saveState?.hasChanges}
              onClick={(event) => { event.currentTarget.closest("details").open = false; onNew(); }}>Create CV</button>}
          </div>
        </details>
        {onOutputLanguageChange && <label className="cv-document-language">
          <select aria-label="Output language" value={outputLanguage} onChange={(event) => onOutputLanguageChange(event.target.value)}>
            {CV_OUTPUT_LANGUAGES.map((language) => <option key={language.value} value={language.value}>{language.label}</option>)}
          </select>
        </label>}
        <div className="cv-workspace-actions">
          <Button
            variant="outline"
            size="sm"
            onClick={onSave}
            disabled={!onSave || !saveState?.canSave || isSaving}
            loading={isSaving}
          >
            <Save size={16} /> {saveState?.status === "error" ? "Retry save" : "Save changes"}
          </Button>
          <Button
            colorPalette="blue"
            size="sm"
            onClick={onDownload}
            disabled={downloadBlocked}
            aria-describedby={`${id}-download`}
          >
            <Download size={16} /> Download PDF
          </Button>
        </div>
        {wizardHeader && <div className="cv-review-ai-action">{wizardHeader.action}</div>}
        <details name={`${id}-document-menu`} className="cv-document-menu cv-document-overflow">
          <summary aria-label="CV actions"><MoreHorizontal size={20} /></summary>
          <div className="cv-document-popover">
            <strong className="cv-document-full-name">{profileId}</strong>
            {wizardHeader && onBack && <button type="button" onClick={onBack}>{backLabel}</button>}
            {wizardHeader && <div className="cv-review-menu-action">{wizardHeader.action}</div>}
            <button type="button" disabled={!onSave || !saveState?.canSave || isSaving} onClick={onSave}>
              {isSaving ? "Saving changes..." : saveState?.status === "error" ? "Retry save" : "Save changes"}
            </button>
            <button type="button" disabled={downloadBlocked} aria-describedby={`${id}-download`} onClick={onDownload}>
              Download PDF
            </button>
            {onOutputLanguageChange && <label>Output language
              <select aria-label="Menu output language" value={outputLanguage} onChange={(event) => onOutputLanguageChange(event.target.value)}>
                {CV_OUTPUT_LANGUAGES.map((language) => <option key={language.value} value={language.value}>{language.label}</option>)}
              </select>
            </label>}
            {onNew && <button type="button" disabled={navigationBusy || saveState?.hasChanges} onClick={onNew}>Create CV</button>}
            {jobAi && <button type="button" onClick={(event) => {
              setMobilePane("edit"); selectTab("job-ai"); event.currentTarget.closest("details").open = false;
            }}>Job &amp; AI</button>}
            {typeof children === "function" && <button type="button" onClick={(event) => {
              setAdvancedOpen(true); setMobilePane("edit"); selectTab("content"); event.currentTarget.closest("details").open = false;
            }}>CV copies & advanced settings</button>}
          </div>
        </details>
      </header>
      <div className="cv-workspace-status" role="status">
        <span className="cv-workspace-save-state" data-state={saveState?.status}>{saveLabel}</span>
        {saveState?.savedRevision > 0 && <span>Last saved: version {saveState.savedRevision}</span>}
        {saveState?.savedRevision === 0 && saveState.status !== "unsaved" && <span>Not saved yet</span>}
        {pdfUrl && previewIsStale && pendingPreviewSaveCount > 0 && (
          <span>{pendingPreviewSaveCount} {pendingPreviewSaveCount === 1 ? "save" : "saves"} since preview</span>
        )}
        <span id={`${id}-download`}>{downloadHint}</span>
      </div>
      {wizardHeader?.status}
      {saveState?.error ? (
        <p className="cv-workspace-error" role="alert">{saveState.error} Your changes remain in this editor. Retry saving before leaving.</p>
      ) : null}
      <div className="cv-workspace-mobile-switch" role="group" aria-label="Workspace view">
        <Button
          variant={mobilePane === "edit" ? "solid" : "ghost"}
          colorPalette="blue"
          aria-pressed={mobilePane === "edit"}
          aria-controls={`${id}-editor`}
          onClick={() => setMobilePane("edit")}
        >Edit CV</Button>
        <Button
          variant={mobilePane === "preview" ? "solid" : "ghost"}
          colorPalette="blue"
          aria-pressed={mobilePane === "preview"}
          aria-controls={`${id}-preview`}
          onClick={() => setMobilePane("preview")}
        >PDF preview</Button>
      </div>
      <div className="cv-workspace-body" ref={bodyRef}
        style={{ "--workspace-editor-ratio": `${editorWidth}fr`, "--workspace-preview-ratio": `${100 - editorWidth}fr` }}
        data-mobile-pane={mobilePane}>
        <div id={`${id}-editor`} className="cv-workspace-editor" aria-label="CV editor">
          <div className="cv-workspace-tabs" role="tablist" aria-label="CV editor tabs" onKeyDown={handleTabKeyDown}>
            {["content", "design", "job-ai"].map((tab) => <button key={tab} type="button"
              id={`${id}-${tab}-tab`} role="tab" aria-selected={editorTab === tab}
              aria-controls={`${id}-${tab}-panel`} tabIndex={editorTab === tab ? 0 : -1}
              onClick={() => selectTab(tab)}>{tab === "content" ? "Content" : tab === "design" ? "Design" : "Job & AI"}</button>)}
          </div>
          <div id={`${id}-content-panel`} className="cv-workspace-tab-panel" role="tabpanel"
            aria-labelledby={`${id}-content-tab`} hidden={editorTab !== "content"}>
            <CvPassageContext.Provider value={passageEditor}>
              {typeof children === "function" ? children({ advancedOpen, setAdvancedOpen }) : children}
            </CvPassageContext.Provider>
          </div>
          <div id={`${id}-design-panel`} className="cv-workspace-tab-panel" role="tabpanel"
            aria-labelledby={`${id}-design-tab`} hidden={editorTab !== "design"}>
            {design}
          </div>
          <div id={`${id}-job-ai-panel`} className="cv-workspace-tab-panel" role="tabpanel"
            aria-labelledby={`${id}-job-ai-tab`} hidden={editorTab !== "job-ai"}>
            <CvPassageContext.Provider value={passageEditor}>
              <CvPassageStatus.Provider value={{ saveLabel, previewLabel, revision: saveState?.savedRevision, setHighlight }}>
                {jobAi}
              </CvPassageStatus.Provider>
            </CvPassageContext.Provider>
          </div>
        </div>
        <div
          className="cv-workspace-divider"
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label="Resize preview and editor panels"
          aria-controls={`${id}-editor ${id}-preview`}
          aria-valuemin={25}
          aria-valuemax={75}
          aria-valuenow={Math.round(editorWidth)}
          aria-valuetext={`${Math.round(editorWidth)}% editor`}
          onKeyDown={(event) => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
            event.preventDefault();
            resize(event.key === "Home" ? 25 : event.key === "End" ? 75
              : editorWidth + (event.key === "ArrowRight" ? 1 : -1) * (event.shiftKey ? 10 : 5));
          }}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            dragRef.current = { x: event.clientX, width: editorWidth };
            event.currentTarget.setPointerCapture(event.pointerId);
            event.currentTarget.focus({ preventScroll: true });
            event.preventDefault();
          }}
          onPointerMove={(event) => {
            const width = bodyRef.current?.clientWidth - 12;
            if (!dragRef.current || !width) return;
            resize(dragRef.current.width + (event.clientX - dragRef.current.x) / width * 100);
          }}
          onPointerUp={(event) => {
            dragRef.current = null;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
          }}
          onPointerCancel={() => { dragRef.current = null; }}
          onLostPointerCapture={() => { dragRef.current = null; }}
        />
        <div id={`${id}-preview`} className="cv-workspace-preview" aria-label="PDF preview">
          <PdfPassageHighlight.Provider value={editorTab === "job-ai" && !downloadBlocked ? highlight : ""}>
            {typeof preview === "function" ? preview({ toolbar, zoom }) : <>{toolbar()}{preview}</>}
          </PdfPassageHighlight.Provider>
        </div>
      </div>
    </section>
  );
}
