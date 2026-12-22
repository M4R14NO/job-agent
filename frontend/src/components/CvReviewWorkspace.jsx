import { useId, useState } from "react";
import { Badge, Button, IconButton } from "@chakra-ui/react";
import { ArrowLeft, Check, ChevronDown, Download, FileText, MoreHorizontal, RefreshCw, Save, Minus, Plus, MoveHorizontal } from "lucide-react";
import { CV_OUTPUT_LANGUAGES } from "../constants/outputLanguages";
import "./review-workspace.css";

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
  onJobDetails,
  pdfUrl,
  isGenerating,
  isDownloading,
  onUpdatePreview,
  onDownload,
  pendingPreviewSaveCount = 0,
  previewIsStale = false,
  pdfError,
  layoutRef,
  layoutStyle,
  previewRef,
  onResizeStart,
  preview,
  children
}) {
  const [mobilePane, setMobilePane] = useState("edit");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [zoom, setZoom] = useState(100);
  const id = useId();
  const hasDraft = Boolean(profileId);
  const isSaving = saveState?.status === "saving";
  const saveLabel = {
    saving: "Saving changes...",
    error: "Changes not saved",
    pending: "Unsaved changes",
    saved: "All changes saved",
    unsaved: "Not saved yet"
  }[saveState?.status] || "Checking save status...";
  const zoomControls = <>
    <IconButton variant="ghost" aria-label="Zoom out" disabled={!pdfUrl || zoom <= 50}
      onClick={() => setZoom((value) => value - 25)}><Minus size={16} /></IconButton>
    <output aria-label="Zoom relative to page width">{zoom}%</output>
    <IconButton variant="ghost" aria-label="Zoom in" disabled={!pdfUrl || zoom >= 300}
      onClick={() => setZoom((value) => value + 25)}><Plus size={16} /></IconButton>
    <IconButton variant="ghost" aria-label="Fit to width" disabled={!pdfUrl}
      onClick={() => setZoom(100)}><MoveHorizontal size={16} /></IconButton>
  </>;
  const toolbar = (
    <div className="pdf-local-toolbar" role="group" aria-label="PDF preview toolbar">
      <div className="pdf-local-update">
        <Button size="sm" variant="outline" onClick={onUpdatePreview} disabled={isGenerating || !onUpdatePreview} aria-busy={isGenerating}>
          <RefreshCw size={15} /> {pdfError ? "Retry preview" : "Update preview"}
          {pendingPreviewSaveCount > 0 && <Badge colorPalette="orange" aria-label={`${pendingPreviewSaveCount} saves since preview`}>{pendingPreviewSaveCount}</Badge>}
        </Button>
        <span role="status" className="cv-workspace-preview-status" data-state={pdfError ? "error" : isGenerating ? "updating" : previewIsStale ? "stale" : "current"}>
          {isGenerating ? "Updating preview..." : pdfError ? "Preview failed" : !pdfUrl
            ? "Preview not rendered yet" : previewIsStale ? "Preview out of date" : "Preview up to date"}
        </span>
      </div>
      {pdfUrl && <div className="pdf-local-zoom" role="group" aria-label="PDF zoom">{zoomControls}</div>}
      {pdfUrl && <details className="cv-document-menu pdf-local-zoom-menu">
        <summary aria-label="Zoom options">{zoom}%<ChevronDown size={16} /></summary>
        <div className="cv-document-popover">{zoomControls}</div>
      </details>}
      {pdfError && <p className="pdf-local-error" role="alert">{pdfError}</p>}
    </div>
  );

  if (!hasDraft) {
    return (
      <section className="cv-workspace-empty" aria-label="CV workspace">
        <FileText size={32} aria-hidden="true" />
        <h2>Ready to create your CV</h2>
        <p>Generate a draft above to start editing. You can then review each section and download your PDF.</p>
      </section>
    );
  }

  return (
    <section className="cv-workspace" aria-label="CV workspace">
      <header className="cv-workspace-toolbar">
        {onBack && <Button variant="ghost" size="sm" onClick={onBack} aria-label={backLabel} className="cv-document-back">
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
              onClick={(event) => { event.currentTarget.closest("details").open = false; onNew(); }}>New CV</button>}
          </div>
        </details>
        {onOutputLanguageChange && <label className="cv-document-language">
          <select aria-label="Output language" value={outputLanguage} onChange={(event) => onOutputLanguageChange(event.target.value)}>
            {CV_OUTPUT_LANGUAGES.map((language) => <option key={language.value} value={language.value}>{language.label}</option>)}
          </select>
        </label>}
          <p className="cv-workspace-save-state" data-state={saveState?.status} role="status">
            {saveState?.status === "saved" ? <Check size={14} aria-hidden="true" /> : null}
            {saveLabel}
          </p>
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
            disabled={!pdfUrl || isGenerating || isDownloading}
            loading={isDownloading}
            title={!pdfUrl ? "Update the preview to enable PDF download" : undefined}
          >
            <Download size={16} /> Download PDF
          </Button>
        </div>
        <details name={`${id}-document-menu`} className="cv-document-menu cv-document-overflow">
          <summary aria-label="CV actions"><MoreHorizontal size={20} /></summary>
          <div className="cv-document-popover">
            <strong className="cv-document-full-name">{profileId}</strong>
            <button type="button" disabled={!onSave || !saveState?.canSave || isSaving} onClick={onSave}>
              {isSaving ? "Saving changes..." : saveState?.status === "error" ? "Retry save" : "Save changes"}
            </button>
            <button type="button" disabled={!pdfUrl || isGenerating || isDownloading} onClick={onDownload}>
              {isDownloading ? "Downloading..." : "Download PDF"}
            </button>
            {onOutputLanguageChange && <label>Output language
              <select aria-label="Menu output language" value={outputLanguage} onChange={(event) => onOutputLanguageChange(event.target.value)}>
                {CV_OUTPUT_LANGUAGES.map((language) => <option key={language.value} value={language.value}>{language.label}</option>)}
              </select>
            </label>}
            {onNew && <button type="button" disabled={navigationBusy || saveState?.hasChanges} onClick={onNew}>New CV</button>}
            {onJobDetails && <button type="button" onClick={onJobDetails}>Job details & AI tailoring (optional)</button>}
            {typeof children === "function" && <button type="button" onClick={(event) => {
              setAdvancedOpen(true); setMobilePane("edit"); event.currentTarget.closest("details").open = false;
            }}>CV copies & advanced settings</button>}
          </div>
        </details>
      </header>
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
      <div className="cv-workspace-body" ref={layoutRef} style={layoutStyle} data-mobile-pane={mobilePane}>
        <div id={`${id}-preview`} ref={previewRef} className="cv-workspace-preview" aria-label="PDF preview and design">
          {typeof preview === "function" ? preview({ toolbar, zoom }) : <>{toolbar}{preview}</>}
        </div>
        <div
          className="cv-workspace-divider"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize preview and editor panels"
          onMouseDown={onResizeStart}
        />
        <div id={`${id}-editor`} className="cv-workspace-editor" aria-label="CV content">
          {typeof children === "function" ? children({ advancedOpen, setAdvancedOpen }) : children}
        </div>
      </div>
    </section>
  );
}
