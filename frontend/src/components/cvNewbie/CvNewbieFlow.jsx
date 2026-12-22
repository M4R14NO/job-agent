import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Eye, EyeOff, WandSparkles } from "lucide-react";
import TemplateStep from "./TemplateStep";
import LanguageStep from "./LanguageStep";
import ResumeStep from "./ResumeStep";
import JobStep from "./JobStep";
import ReviewStep from "./ReviewStep";

export default function CvNewbieFlow({
  step,
  stepOrder,
  stepLabelMap,
  onStepChange,
  onNext,
  onBack,
  canAdvanceFromStep,
  cvTemplateId,
  onCvTemplateIdChange,
  cvOutputLanguage,
  onCvOutputLanguageChange,
  resumeText,
  onResumeTextChange,
  applicationContext,
  onApplicationContextChange,
  onGenerateDraft,
  isGeneratingDraft,
  reviewActionLabel,
  reviewActionDisabled,
  draftError,
  hasDraft,
  branchReviewMode,
  reviewContent,
  showResumeExample,
  onToggleResumeExample
}) {
  const stepperRef = useRef(null);
  const stepIndex = Math.max(0, stepOrder.indexOf(step));
  const canGoNext = canAdvanceFromStep(step);
  const resolvedReviewLabel = reviewActionLabel || "Generate draft";
  const resolvedReviewDisabled = Boolean(reviewActionDisabled);

  useEffect(() => {
    const stepper = stepperRef.current;
    const activeStep = stepper?.querySelector('[aria-selected="true"]');
    if (!activeStep) return undefined;
    const observer = new ResizeObserver(() => {
      activeStep.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    observer.observe(stepper);
    return () => observer.disconnect();
  }, [step]);

  const headerNote = (() => {
    if (step === "review") {
      if (branchReviewMode) {
        return "Edit directly below, or click \"Adapt CV to new job\" for a fresh AI adaptation.";
      }
      return null;
    }
    if (!hasDraft) return null;
    if (step === "template") {
      return "You already generated a draft. Change the template and regenerate to update the CV.";
    }
    if (step === "language") {
      return "Draft already generated. Regenerate after changing the output language.";
    }
    if (step === "resume") {
      return "Draft already generated. Update this text and regenerate to refresh the draft.";
    }
    if (step === "job") {
      return "Draft already generated. Update job context and regenerate to refresh the draft.";
    }
    return null;
  })();

  const renderStepContent = () => {
    switch (step) {
      case "template":
        return (
          <TemplateStep
            cvTemplateId={cvTemplateId}
            onCvTemplateIdChange={onCvTemplateIdChange}
          />
        );
      case "language":
        return (
          <LanguageStep
            cvOutputLanguage={cvOutputLanguage}
            onCvOutputLanguageChange={onCvOutputLanguageChange}
          />
        );
      case "resume":
        return (
          <ResumeStep
            resumeText={resumeText}
            onResumeTextChange={onResumeTextChange}
            showExample={Boolean(showResumeExample)}
          />
        );
      case "job":
        return (
          <JobStep
            applicationContext={applicationContext}
            onApplicationContextChange={onApplicationContextChange}
          />
        );
      case "review":
      default:
        return null;
    }
  };

  const wizardHeader = {
    navigation: (
      <div className="cv-review-navigation">
        <button type="button" className="secondary" onClick={onBack}>
          <ArrowLeft size={14} aria-hidden="true" /> Back
        </button>
        <details className="cv-document-menu cv-review-step-menu">
          <summary aria-label="Jump to CV step">
            Step {stepIndex + 1} of {stepOrder.length}<ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="cv-document-popover">
            {stepOrder.map((stepId, index) => (
              <button key={stepId} type="button" aria-current={stepId === step ? "step" : undefined}
                onClick={(event) => {
                  event.currentTarget.closest("details").open = false;
                  onStepChange(stepId);
                }}>
                {index + 1} {stepLabelMap[stepId]}
              </button>
            ))}
          </div>
        </details>
      </div>
    ),
    action: (
      <button type="button" className={`${hasDraft ? "secondary" : "primary"} cv-step-next`}
        onClick={onGenerateDraft} disabled={resolvedReviewDisabled} aria-busy={isGeneratingDraft}>
        {isGeneratingDraft ? <span className="cv-step-spinner" aria-hidden="true" />
          : <WandSparkles size={14} aria-hidden="true" />}
        {isGeneratingDraft ? "Generating..." : resolvedReviewLabel}
      </button>
    ),
    status: (
      <>
        {isGeneratingDraft && <div className="cv-review-generation" role="status">
          <span>Generating CV... The AI request can take a few moments.</span>
          <div className="cv-review-progress-track">
            <span className="cv-review-progress-bar" aria-hidden="true" />
          </div>
        </div>}
        {draftError && <p className="cv-review-generation-error" role="alert">
          {draftError} Retry using "{resolvedReviewLabel}".
        </p>}
        {headerNote && <p className="cv-review-guidance" role="note">{headerNote}</p>}
      </>
    )
  };
  const usesDocumentHeader = typeof reviewContent === "function";

  return (
    <div className={`cv-newbie-flow${step === "review" ? " is-review" : ""}`}>
      {step !== "review" && <div className="cv-stepper-shell">
        <div ref={stepperRef} className="cv-stepper is-compact" role="tablist" aria-label="CV creation steps">
          {stepOrder.map((stepId, index) => {
            const isActive = stepId === step;
            const isComplete = index < stepIndex;
            return (
              <button
                key={stepId}
                type="button"
                className={`cv-step${isActive ? " is-active" : ""}${isComplete ? " is-complete" : ""}`}
                onClick={() => onStepChange(stepId)}
                role="tab"
                aria-selected={isActive}
              >
                <span className="cv-step-index">{index + 1}</span>
                <span className="cv-step-text">
                  <span className="cv-step-title">{stepLabelMap[stepId]}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>}

      <div className="cv-step-card">
        {step !== "review" && <div className={`cv-step-card-header${headerNote ? " has-note" : ""}`}>
          {headerNote ? (
            <div className="cv-step-note cv-step-header-note" role="note" aria-label="Step guidance">
              {headerNote}
            </div>
          ) : null}
          <div className="cv-step-actions">
            {step === "resume" ? (
              <button
                type="button"
                className="secondary"
                onClick={onToggleResumeExample}
              >
                {showResumeExample ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                {showResumeExample ? "Hide example" : "Show example"}
              </button>
            ) : null}
            <button
              type="button"
              className="secondary"
              onClick={onBack}
              disabled={stepIndex === 0}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Back
            </button>
            <button
                type="button"
                className="primary cv-step-next"
                onClick={onNext}
                disabled={!canGoNext}
              >
                Next
                <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>}
        {renderStepContent()}
        <div hidden={step !== "review"}>
          {!usesDocumentHeader && <header className="cv-review-fallback-header">
            {wizardHeader.navigation}{wizardHeader.action}{wizardHeader.status}
          </header>}
          <ReviewStep
            reviewContent={usesDocumentHeader ? reviewContent({ wizardHeader }) : reviewContent}
          />
        </div>
      </div>
    </div>
  );
}
