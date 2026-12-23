import { Check } from "lucide-react";
import CvDesignThumbnail from "../CvDesignThumbnail";

const TEMPLATE_OPTIONS = [
  {
    id: "awesomecv",
    title: "AwesomeCV",
    description: "Clean, traditional layout with strong section hierarchy.",
    previewSrc: "/template-previews/preview-awesomecv.png"
  },
  {
    id: "hipstercv",
    title: "HipsterCV",
    description: "Modern split layout with sidebar highlights.",
    previewSrc: "/template-previews/preview-hipstercv.png"
  }
];

export function TemplateCards({ cvTemplateId, onCvTemplateIdChange, themeColor, disabled = false }) {
  return (
      <div className="cv-template-grid" role="group" aria-label="Template">
        {TEMPLATE_OPTIONS.map((option) => {
          const isSelected = cvTemplateId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              className={`cv-template-card${isSelected ? " is-selected" : ""}`}
              disabled={disabled}
              onClick={() => onCvTemplateIdChange(option.id)}
              aria-pressed={isSelected}
            >
              <div className="cv-template-meta">
                <h3>{option.title}</h3>
                <span className="cv-template-selection">
                  {isSelected ? <><Check size={16} aria-hidden="true" /> Selected</> : "Select template"}
                </span>
                <p className="helper">{option.description}</p>
              </div>
              <div className="cv-template-preview">
                {themeColor ? <CvDesignThumbnail profile={{
                  profile_id: option.title,
                  template_id: option.id,
                  theme_color: themeColor
                }} /> : <img
                  src={option.previewSrc}
                  alt={`${option.title} template preview`}
                  className="cv-template-preview-image"
                  loading="lazy"
                />}
              </div>
            </button>
          );
        })}
      </div>
  );
}

export default function TemplateStep(props) {
  return <div className="cv-step-content"><TemplateCards {...props} /></div>;
}
