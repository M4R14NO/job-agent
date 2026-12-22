import { Button } from "@chakra-ui/react";

export default function CvDesignControls({
  templateId,
  onTemplateIdChange,
  themeColor,
  onThemeColorChange,
  showProfileImage,
  onShowProfileImageChange,
  hasProfileImage = true,
  onUploadProfileImage,
  onClearProfileImage,
  isUploadingProfileImage,
  imageStatus,
  hipsterHeaderAlign,
  onHipsterHeaderAlignChange,
  hipsterHeaderTitleSize,
  onHipsterHeaderTitleSizeChange,
  hipsterHeaderSubtitleSize,
  onHipsterHeaderSubtitleSizeChange,
  disabled = false,
  onTemplateKeyDown
}) {
  const supported = templateId === "awesomecv" || templateId === "hipstercv";
  return (
    <div className="cv-workspace-design">
      {onTemplateIdChange && <label>Template
        <select aria-label="Template" value={templateId} disabled={disabled} onKeyDown={onTemplateKeyDown}
          onChange={(event) => onTemplateIdChange(event.target.value)}>
          <option value="awesomecv">AwesomeCV</option>
          <option value="hipstercv">HipsterCV</option>
        </select>
      </label>}
      {supported && onThemeColorChange && <label>Color
        <input type="color" aria-label="Theme color" value={themeColor || "#496E8C"} disabled={disabled}
          onChange={(event) => onThemeColorChange(event.target.value)} />
      </label>}
      {supported && onShowProfileImageChange && <div className="cv-photo-controls">
        <Button variant="ghost" className="cv-photo-switch" role="switch" aria-label="Show profile image"
          aria-checked={hasProfileImage && showProfileImage !== false} disabled={disabled || !hasProfileImage}
          onClick={() => onShowProfileImageChange(showProfileImage === false)}>
          <span className="cv-photo-switch-track" aria-hidden="true"><span /></span>
          Show photo in CV
        </Button>
        {!hasProfileImage && <span className="helper">Upload a photo to enable this setting.</span>}
      </div>}
      {supported && onUploadProfileImage && <div className="cv-photo-controls">
        <label>Profile image
          <input type="file" aria-label="Upload profile image" accept="image/png,image/jpeg,image/webp"
            disabled={disabled || isUploadingProfileImage}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) onUploadProfileImage(file);
            }} />
        </label>
        {isUploadingProfileImage && <p role="status">Uploading photo...</p>}
        {hasProfileImage && onClearProfileImage && <Button variant="outline"
          disabled={disabled || isUploadingProfileImage} onClick={onClearProfileImage}>Remove photo</Button>}
        {imageStatus && <p role="status">{imageStatus}</p>}
      </div>}
      {templateId === "hipstercv" && <>
        {onHipsterHeaderAlignChange && <label>Text align
          <select aria-label="Text align" value={hipsterHeaderAlign || "right"} disabled={disabled}
            onChange={(event) => onHipsterHeaderAlignChange(event.target.value)}>
            <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
          </select>
        </label>}
        {onHipsterHeaderTitleSizeChange && <label>Title size
          <select aria-label="Title size" value={hipsterHeaderTitleSize || "Huge"} disabled={disabled}
            onChange={(event) => onHipsterHeaderTitleSizeChange(event.target.value)}>
            <option value="Large">Large</option><option value="LARGE">LARGE</option>
            <option value="huge">huge</option><option value="Huge">Huge</option>
          </select>
        </label>}
        {onHipsterHeaderSubtitleSizeChange && <label>Subtitle size
          <select aria-label="Subtitle size" value={hipsterHeaderSubtitleSize || "Large"} disabled={disabled}
            onChange={(event) => onHipsterHeaderSubtitleSizeChange(event.target.value)}>
            <option value="normalsize">Normal</option><option value="large">large</option><option value="Large">Large</option>
          </select>
        </label>}
      </>}
    </div>
  );
}
