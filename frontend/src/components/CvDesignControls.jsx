import { Button } from "@chakra-ui/react";
import { Check, ChevronDown, Palette } from "lucide-react";
import { TemplateCards } from "./cvNewbie/TemplateStep";
import { DEFAULT_TEMPLATE_THEME_COLORS, normalizeHexColor } from "../workflow/profiles/profilePayloadUtils";

const ACCENT_COLORS = [
  { name: "Red", value: "#C0392B" },
  { name: "Blue", value: "#496E8C" },
  { name: "Green", value: "#27745A" },
  { name: "Purple", value: "#74549A" },
  { name: "Amber", value: "#986719" },
  { name: "Charcoal", value: "#374151" }
];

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
  disabled = false
}) {
  const supported = templateId === "awesomecv" || templateId === "hipstercv";
  const color = normalizeHexColor(themeColor, DEFAULT_TEMPLATE_THEME_COLORS[templateId]);
  const selectedColor = ACCENT_COLORS.find((option) => option.value === color);
  const resetDesign = () => {
    onThemeColorChange?.(DEFAULT_TEMPLATE_THEME_COLORS[templateId]);
    onShowProfileImageChange?.(true);
    if (templateId === "hipstercv") {
      onHipsterHeaderAlignChange?.("right");
      onHipsterHeaderTitleSizeChange?.("Huge");
      onHipsterHeaderSubtitleSizeChange?.("Large");
    }
  };
  return (
    <div className="cv-workspace-design">
      {onTemplateIdChange && <section className="cv-design-section">
        <h2>Template</h2>
        <TemplateCards cvTemplateId={templateId} onCvTemplateIdChange={onTemplateIdChange}
          themeColor={color} disabled={disabled} />
      </section>}
      {supported && onThemeColorChange && <section className="cv-design-section">
        <h2>Accent color</h2>
        <div className="cv-color-palette" role="group" aria-label="Accent color palette">
          {ACCENT_COLORS.map((option) => <Button key={option.value} variant="outline"
            className="cv-color-option" aria-label={`${option.name} ${option.value}`}
            aria-pressed={color === option.value} disabled={disabled}
            onClick={() => onThemeColorChange(option.value)}>
            <span className="cv-color-swatch" style={{ backgroundColor: option.value }} aria-hidden="true" />
            {option.name}
            {color === option.value && <Check size={16} aria-hidden="true" />}
          </Button>)}
          <label className="cv-color-custom" data-selected={!selectedColor} data-disabled={disabled}
            title="Choose a custom accent color">
            <Palette size={18} aria-hidden="true" />
            Custom
            {!selectedColor && <Check size={16} aria-hidden="true" />}
            <input type="color" aria-label="Theme color" value={color} disabled={disabled}
              onChange={(event) => onThemeColorChange(event.target.value)} />
          </label>
        </div>
        <p className="helper" role="status">Selected: {selectedColor?.name || "Custom"} {color}</p>
      </section>}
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
        {hasProfileImage && onClearProfileImage && <Button variant="ghost" colorPalette="red"
          disabled={disabled || isUploadingProfileImage} onClick={onClearProfileImage}>Remove photo</Button>}
        {imageStatus && <p role="status">{imageStatus}</p>}
      </div>}
      {templateId === "hipstercv" && (onHipsterHeaderAlignChange || onHipsterHeaderTitleSizeChange || onHipsterHeaderSubtitleSizeChange) && <details className="cv-design-typography">
        <summary>Typography <ChevronDown size={16} aria-hidden="true" /></summary>
        <div className="cv-design-section">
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
        </div>
      </details>}
      {supported && (onThemeColorChange || onShowProfileImageChange || (templateId === "hipstercv" &&
        (onHipsterHeaderAlignChange || onHipsterHeaderTitleSizeChange || onHipsterHeaderSubtitleSizeChange))) &&
        <Button variant="outline" className="cv-design-reset" disabled={disabled} onClick={resetDesign}>
          Reset to template defaults
        </Button>}
    </div>
  );
}
