import { useId, useState } from "react";
import { Badge, Button } from "@chakra-ui/react";
import { Check, Download, FileText, RefreshCw, Save } from "lucide-react";
import "./review-workspace.css";

export default function CvReviewWorkspace({
  profileId,
  jobTitle,
  saveState,
  onSave,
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
        <div className="cv-workspace-identity">
          <p className="cv-workspace-eyebrow">Your CV</p>
          <h2>{profileId}</h2>
          {jobTitle ? <p className="cv-workspace-job">{jobTitle}</p> : null}
          <p className="cv-workspace-save-state" data-state={saveState?.status} role="status">
            {saveState?.status === "saved" ? <Check size={14} aria-hidden="true" /> : null}
            {saveLabel}
          </p>
        </div>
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
      </header>
      {saveState?.error ? (
        <p className="cv-workspace-error" role="alert">{saveState.error} Your changes remain in this editor. Retry saving before leaving.</p>
      ) : null}
      {pdfError ? <p className="cv-workspace-error" role="alert">{pdfError}</p> : null}
      <div className="cv-workspace-preview-bar">
        <div role="status" className="cv-workspace-preview-status">
          <span>{isGenerating
            ? "Updating preview..."
            : !pdfUrl
              ? "Preview not rendered yet"
              : previewIsStale ? "Preview out of date" : "Preview up to date"}</span>
          {pendingPreviewSaveCount > 0 ? (
            <Badge colorPalette="orange">{pendingPreviewSaveCount} {pendingPreviewSaveCount === 1 ? "save" : "saves"} since preview</Badge>
          ) : null}
        </div>
        <Button size="sm" variant="outline" onClick={onUpdatePreview} disabled={isGenerating} loading={isGenerating}>
          <RefreshCw size={15} /> Update preview
        </Button>
      </div>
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
          {preview}
        </div>
        <div
          className="cv-workspace-divider"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize preview and editor panels"
          onMouseDown={onResizeStart}
        />
        <div id={`${id}-editor`} className="cv-workspace-editor" aria-label="CV content">
          {children}
        </div>
      </div>
    </section>
  );
}
