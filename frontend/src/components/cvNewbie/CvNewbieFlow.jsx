import { Button } from "@chakra-ui/react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, WandSparkles } from "lucide-react";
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
  const stepIndex = Math.max(0, stepOrder.indexOf(step));
  const canGoNext = canAdvanceFromStep(step);
  const resolvedReviewLabel = reviewActionLabel || "Generate draft";
  const resolvedReviewDisabled = Boolean(reviewActionDisabled);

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
    needsCvText: !branchReviewMode && !resumeText?.trim(),
    navigation: (
      <div className="cv-review-navigation">
        <Button variant="ghost" onClick={onBack} disabled={stepIndex === 0}>
          <ArrowLeft size={16} aria-hidden="true" /> Back
        </Button>
      </div>
    ),
    action: (
      <Button variant={hasDraft ? "outline" : "solid"} colorPalette="blue" className={`${hasDraft ? "secondary" : "primary"} cv-step-next`}
        onClick={onGenerateDraft} disabled={resolvedReviewDisabled} aria-busy={isGeneratingDraft}>
        {isGeneratingDraft ? <span className="cv-step-spinner" aria-hidden="true" />
          : <WandSparkles size={16} aria-hidden="true" />}
        {isGeneratingDraft ? "Generating..." : resolvedReviewLabel}
      </Button>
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
      <div className="cv-step-card">
        <nav aria-label="CV creation steps" className="cv-step-strip">
          <h2 aria-live="polite">{`${stepIndex + 1}/${stepOrder.length} · ${stepLabelMap[step]}`}</h2>
          <div>
            {stepOrder.map((stepId, index) => (
              <button key={stepId} type="button" aria-label={`${index + 1} · ${stepLabelMap[stepId]}`}
                aria-current={stepId === step ? "step" : undefined}
                onClick={() => onStepChange(stepId)}>
                {index + 1}<span>{stepLabelMap[stepId]}</span>
              </button>
            ))}
          </div>
        </nav>
        {step !== "review" && <div className={`cv-step-card-header${headerNote ? " has-note" : ""}`}>
          {wizardHeader.navigation}
          {headerNote ? (
            <div className="cv-step-note cv-step-header-note" role="note" aria-label="Step guidance">
              {headerNote}
            </div>
          ) : null}
          <div className="cv-step-actions">
            {step === "resume" ? (
              <Button variant="ghost"
                type="button"
                onClick={onToggleResumeExample}
              >
                {showResumeExample ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                {showResumeExample ? "Hide example" : "Show example"}
              </Button>
            ) : null}
            <Button colorPalette="blue"
                type="button"
                className="cv-step-next"
                onClick={onNext}
                disabled={!canGoNext}
              >
                Next
                <ArrowRight size={16} aria-hidden="true" />
            </Button>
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
