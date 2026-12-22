export default function CvDesignControls({
  templateId,
  onTemplateIdChange,
  themeColor,
  onThemeColorChange,
  showProfileImage,
  onShowProfileImageChange,
  hasProfileImage = true,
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
      {supported && onShowProfileImageChange && <label>Photo
        <button type="button" className="secondary" role="switch" aria-label="Show profile image"
          aria-checked={hasProfileImage && showProfileImage !== false} disabled={disabled || !hasProfileImage}
          onClick={() => onShowProfileImageChange(showProfileImage === false)}>
          {hasProfileImage && showProfileImage !== false ? "Photo shown" : "Photo hidden"}
        </button>
        {!hasProfileImage && <span className="helper">Upload a profile image in Content to enable this setting.</span>}
      </label>}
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
