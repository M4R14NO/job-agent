import { JobActionsCard, JobDetailsCard, PdfPreviewCard } from "../JobModal";
import CvEntry from "../CvEntry";
import CvReview from "../CvReview";
import CvDraftWizard from "../cvNewbie/CvDraftWizard";
import CvReviewWorkspace from "../CvReviewWorkspace";
import CvDesignControls from "../CvDesignControls";
import CvJobAiPanel from "../CvJobAiPanel";

export default function JobSearchCreateCvWorkflowView({ viewModel }) {
  const {
    handleBackToResults,
    selectedJob,
    panelEyebrow,
    panelTitle,
    activeJobAction,
    cvReview,
    cvDraftState,
    setActiveJobAction,
    initializeJobCvContext,
    actionLabel,
    showActionSwitcher,
    handleSwitchJobAction,
    switchActionLabel,
    showActionsPanel,
    descriptionHtml,
    cvProfiles,
    profilesLoading,
    profilesError,
    selectedProfileId,
    setSelectedProfileId,
    loadProfileIntoJobCvContext,
    handleDeleteProfiles,
    handleExportProfiles,
    handleImportProfiles,
    handleUpdateApplicationProfileData,
    handleRemapProfileCvText,
    handleCreateNewEntry,
    isCreatingProfileEntry,
    isLoadingProfile,
    isUpdatingProfileCvText,
    isRemappingProfileCvText,
    cvRemapProgress,
    cvEntryError,
    isProfileBulkActionBusy,
    cvTemplateId,
    handleTemplateIdChange,
    cvOutputLanguage,
    setCvOutputLanguage,
    applicationContext,
    handleApplicationContextChange,
    resumeText,
    setResumeText,
    newProfileId,
    setNewProfileId,
    draftProfileId,
    isDraftProfileActive,
    showW1TailorAction,
    buildCompanySuffixProfileId,
    pdfPreviewUrl,
    isPdfGenerating,
    isPdfDownloading,
    resolveTemplateThemeColor,
    handleThemeColorChange,
    handleShowProfileImageChange,
    handleHipsterHeaderAlignChange,
    handleHipsterHeaderTitleSizeChange,
    handleHipsterHeaderSubtitleSizeChange,
    handleUpdatePdfPreview,
    handleDownloadPdf,
    pendingPreviewSaveCount,
    previewIsStale,
    saveState,
    onSave,
    pdfError,
    selectedModel,
    modelError,
    lmTimeout,
    onLmTimeoutChange,
    handleCvDraftStateChange,
    setCvPreviewPayload,
    handleCvReviewProfileSaved,
    handleUploadProfileImage,
    handleClearProfileImage,
    isUploadingProfileImage,
    showJobCoverPanel,
    showJobCvEntryPanel,
    isJobCvChoiceStep,
    handleChooseCreateJobCv,
    handleChooseBranchJobCv,
    isJobCvCreateStep,
    isJobCvBranchReviewStep,
    handleNewbieDraftGenerated,
    handleBranchDraftGenerated,
    onBeforeStepLeave,
    isJobCvBranchStep,
    handleStartCvReview
  } = viewModel;
  const isSingleColumnLayout =
    (showJobCvEntryPanel && !showJobCoverPanel) ||
    (!showActionsPanel && !cvReview);

  return (
    <div className="panel-page">
      <div className="panel-topbar-shell">
        <header className="panel-topbar">
          <button className="secondary" onClick={handleBackToResults}>
            {selectedJob ? "Back to results" : "Back to start"}
          </button>
          <div className="panel-heading">
            <p className="eyebrow">{panelEyebrow}</p>
            <h2>{panelTitle}</h2>
            {selectedJob?.company && <p className="subtitle">{selectedJob.company}</p>}
          </div>
          <div className="panel-actions">
            {activeJobAction === "none" && !cvReview ? (
              <>
                <button
                  className="cta cta-cover llm-action-button"
                  onClick={() => setActiveJobAction("cover")}
                  title="Use AI to draft a cover letter for the selected job based on your resume and job details."
                >
                  Generate cover letter
                </button>
                <button
                  className="cta cta-cv llm-action-button"
                  onClick={() => {
                    initializeJobCvContext(selectedJob);
                  }}
                  title="Use AI to turn your resume text and job context into an editable CV draft."
                >
                  Generate CV
                </button>
              </>
            ) : (
              <>
                <span className="action-pill">{actionLabel}</span>
                {showActionSwitcher && (
                  <button
                    className="cta cta-switch"
                    onClick={handleSwitchJobAction}
                  >
                    {switchActionLabel}
                  </button>
                )}
              </>
            )}
          </div>
        </header>
      </div>
      <div className={`panel-body ${isSingleColumnLayout ? "is-single" : ""}`}>
        <>
          {showJobCoverPanel || !showActionsPanel ? (
            <div className="panel-column">
              <JobDetailsCard
                job={selectedJob}
                descriptionHtml={descriptionHtml}
                collapsible={showActionsPanel || Boolean(cvReview)}
                defaultCollapsed={showActionsPanel || Boolean(cvReview)}
              />
            </div>
          ) : null}
          {showJobCvEntryPanel ? (
            <div className="panel-column">
                {isJobCvChoiceStep ? (
                  <div className="panel-card cv-flow-choice-card">
                    <div className="panel-header">
                      <div>
                        <p className="eyebrow">CV generation</p>
                        <h2>How do you want to start?</h2>
                      </div>
                    </div>
                    <p className="helper">Select one path to continue for this job.</p>
                    <div className="inline-actions">
                      <button type="button" className="cta cta-cv" onClick={handleChooseCreateJobCv}>
                        Create new CV
                      </button>
                      <button type="button" className="secondary" onClick={handleChooseBranchJobCv}>
                        Branch from existing CV
                      </button>
                    </div>
                  </div>
                ) : (isJobCvCreateStep || isJobCvBranchReviewStep) ? (
                  <div className="panel-card cv-flow-choice-card">
                    <CvDraftWizard
                      cvTemplateId={cvTemplateId}
                      onTemplateIdChange={handleTemplateIdChange}
                      cvOutputLanguage={cvOutputLanguage}
                      onCvOutputLanguageChange={setCvOutputLanguage}
                      resumeText={resumeText}
                      onResumeTextChange={setResumeText}
                      applicationContext={applicationContext}
                      onApplicationContextChange={handleApplicationContextChange}
                      newProfileId={newProfileId}
                      onDraftGenerated={isJobCvBranchReviewStep ? handleBranchDraftGenerated : handleNewbieDraftGenerated}
                      cvReview={cvReview}
                      selectedModel={selectedModel}
                      modelError={modelError}
                      lmTimeout={lmTimeout}
                      onBeforeStepLeave={onBeforeStepLeave}
                      branchReviewMode={isJobCvBranchReviewStep}
                      reviewContent={({ wizardHeader, onAdapt, adaptationDisabled, isAdapting }) => (
                        <CvReviewWorkspace
                          wizardHeader={wizardHeader}
                          key={cvReview?.canonical?.profile_id}
                          profileId={cvReview ? cvReview.canonical?.profile_id || cvReview.initialProfileId || "Untitled CV" : ""}
                          jobTitle={applicationContext.job_title || selectedJob?.title}
                          saveState={saveState}
                          onSave={onSave}
                          outputLanguage={cvOutputLanguage}
                          onOutputLanguageChange={setCvOutputLanguage}
                          onBack={handleBackToResults}
                          backLabel="Back to results"
                          profiles={cvProfiles}
                          onSwitch={loadProfileIntoJobCvContext ? (profile) => loadProfileIntoJobCvContext(profile.profile_id) : undefined}
                          navigationBusy={isLoadingProfile || saveState?.hasChanges || saveState?.status === "saving"}
                          onNew={handleChooseCreateJobCv}
                          pdfUrl={pdfPreviewUrl}
                          isGenerating={isPdfGenerating}
                          isDownloading={isPdfDownloading}
                          onUpdatePreview={handleUpdatePdfPreview}
                          onDownload={handleDownloadPdf}
                          pendingPreviewSaveCount={pendingPreviewSaveCount}
                          previewIsStale={previewIsStale}
                          pdfError={pdfError}
                          jobAi={<CvJobAiPanel
                            outputLanguage={cvOutputLanguage || cvReview?.outputLanguage}
                            profileId={cvReview?.canonical?.profile_id}
                            cvData={cvDraftState?.sourceProfileId && cvDraftState.sourceProfileId === cvReview?.canonical?.profile_id
                              ? cvDraftState.payload?.data : cvReview?.canonical?.data}
                            profiles={cvProfiles}
                            applicationContext={applicationContext}
                            onApplicationContextChange={handleApplicationContextChange}
                            resumeText={resumeText}
                            onResumeTextChange={setResumeText}
                            selectedModel={selectedModel}
                            lmTimeout={lmTimeout}
                            onLmTimeoutChange={onLmTimeoutChange}
                            saveState={saveState}
                            onCreateTailoredCopy={handleRemapProfileCvText}
                            onAdapt={isJobCvBranchReviewStep ? onAdapt : undefined}
                            adaptationDisabled={adaptationDisabled}
                            busy={isAdapting || isRemappingProfileCvText || saveState?.status === "saving"}
                            error={cvEntryError}
                          />}
                          design={<CvDesignControls
                            templateId={cvReview?.templateId || cvTemplateId}
                            onTemplateIdChange={handleTemplateIdChange}
                            themeColor={resolveTemplateThemeColor(cvReview?.templateId || cvTemplateId || "awesomecv")}
                            onThemeColorChange={handleThemeColorChange}
                            showProfileImage={applicationContext.show_profile_image !== false}
                            onShowProfileImageChange={handleShowProfileImageChange}
                            hasProfileImage={Boolean(applicationContext.profile_image)}
                            onUploadProfileImage={handleUploadProfileImage}
                            onClearProfileImage={handleClearProfileImage}
                            isUploadingProfileImage={isUploadingProfileImage}
                            imageStatus={cvEntryError}
                            hipsterHeaderAlign={applicationContext.header_text_align}
                            onHipsterHeaderAlignChange={handleHipsterHeaderAlignChange}
                            hipsterHeaderTitleSize={applicationContext.header_title_size}
                            onHipsterHeaderTitleSizeChange={handleHipsterHeaderTitleSizeChange}
                            hipsterHeaderSubtitleSize={applicationContext.header_subtitle_size}
                            onHipsterHeaderSubtitleSizeChange={handleHipsterHeaderSubtitleSizeChange}
                            disabled={isPdfGenerating}
                          />}
                          preview={({ toolbar, zoom }) => (
                            <PdfPreviewCard
                              workspaceMode
                              previewToolbar={toolbar}
                              zoom={zoom}
                              previewIsStale={previewIsStale}
                              pdfUrl={pdfPreviewUrl}
                              isGenerating={isPdfGenerating}
                              isDownloading={isPdfDownloading}
                              onUpdate={handleUpdatePdfPreview}
                              onDownload={handleDownloadPdf}
                              unsyncedSaveCount={pendingPreviewSaveCount}
                              disabled={!cvReview}
                              disabledReason="Generate a draft to enable preview."
                            />
                          )}
                        >
                            {({ advancedOpen, setAdvancedOpen }) => cvReview ? (
                              <CvReview
                                workspaceMode
                                advancedOpen={advancedOpen}
                                onAdvancedOpenChange={setAdvancedOpen}
                                canonical={cvReview.canonical}
                                job={cvReview.job}
                                templateId={cvReview.templateId}
                                docType={cvReview.docType}
                                outputLanguage={cvOutputLanguage || cvReview.outputLanguage}
                                model={selectedModel}
                                lmTimeout={lmTimeout}
                                resumeText={resumeText}
                                applicationContext={applicationContext}
                                initialProfileId={cvReview.initialProfileId}
                                onDraftStateChange={handleCvDraftStateChange}
                                onPreviewPayloadChange={setCvPreviewPayload}
                                onProfileSaved={handleCvReviewProfileSaved}
                                onUploadProfileImage={handleUploadProfileImage}
                                onClearProfileImage={handleClearProfileImage}
                                isUploadingProfileImage={isUploadingProfileImage}
                              />
                            ) : null}
                        </CvReviewWorkspace>
                      )}
                      initialStep={isJobCvBranchReviewStep ? "review" : "template"}
                    />
                  </div>
                ) : (
                  <CvEntry
                    cvProfiles={cvProfiles}
                    profilesLoading={profilesLoading}
                    profilesError={profilesError}
                    selectedProfileId={selectedProfileId}
                    onSelectedProfileIdChange={setSelectedProfileId}
                    onProfileRowSelect={(profile) => loadProfileIntoJobCvContext(profile?.profile_id || "")}
                    onDeleteProfiles={handleDeleteProfiles}
                    onExportProfiles={handleExportProfiles}
                    onImportProfiles={handleImportProfiles}
                    onUpdateProfileCvText={handleUpdateApplicationProfileData}
                    onRemapProfileCvText={handleRemapProfileCvText}
                    onCreateNewEntry={handleCreateNewEntry}
                    isCreatingProfileEntry={isCreatingProfileEntry}
                    isLoadingProfile={isLoadingProfile}
                    isUpdatingProfileCvText={isUpdatingProfileCvText}
                    isRemappingProfileCvText={isRemappingProfileCvText}
                    remapProgress={cvRemapProgress}
                    cvEntryError={cvEntryError}
                    isProfileBulkActionBusy={isProfileBulkActionBusy}
                    cvTemplateId={cvTemplateId}
                    onCvTemplateIdChange={handleTemplateIdChange}
                    cvOutputLanguage={cvOutputLanguage}
                    onCvOutputLanguageChange={setCvOutputLanguage}
                    applicationContext={applicationContext}
                    onApplicationContextChange={handleApplicationContextChange}
                    resumeText={resumeText}
                    onResumeTextChange={setResumeText}
                    newProfileId={newProfileId}
                    onNewProfileIdChange={setNewProfileId}
                    draftProfileId={draftProfileId}
                    isDraftProfileActive={isDraftProfileActive}
                    contextMode="job"
                    hideUpdateAction={isJobCvBranchStep}
                    hideTailorAction={isJobCvBranchStep || !showW1TailorAction || Boolean(cvReview)}
                    hideTailorProgress={Boolean(cvReview)}
                    applicationContextDefaultCollapsed={isJobCvBranchStep || Boolean(cvReview)}
                    collapsible={Boolean(cvReview)}
                    defaultCollapsed={Boolean(cvReview)}
                    autoCollapseOnScroll={Boolean(cvReview)}
                    tailorActionDisabled={isRemappingProfileCvText || isLoadingProfile || !resumeText.trim()}
                    remapSuggestionBuilder={({ defaultSuggested, selectedProfile: profile }) => {
                      const baseId = profile?.profile_id || selectedProfileId || newProfileId || defaultSuggested || "profile";
                      return buildCompanySuffixProfileId({
                        baseId,
                        company: selectedJob?.company || applicationContext.company || "company"
                      });
                    }}
                    tailorContext={{
                      jobTitle: selectedJob?.title || applicationContext.job_title || "",
                      company: selectedJob?.company || applicationContext.company || "",
                      sourceProfileId: selectedProfileId || "",
                      targetProfileId: newProfileId || "",
                      templateId: cvTemplateId,
                      outputLanguage: cvOutputLanguage
                    }}
                  />
                )}
              </div>
          ) : null}
          {showJobCoverPanel ? (
            <div className="panel-column">
              <JobActionsCard
                mode={activeJobAction}
                job={selectedJob}
                resumeText={resumeText}
                onResumeTextChange={setResumeText}
                selectedModel={selectedModel}
                lmTimeout={lmTimeout}
                onStartCvReview={handleStartCvReview}
              />
            </div>
          ) : null}
        </>
      </div>
    </div>
  );
}
import { useState } from "react";
