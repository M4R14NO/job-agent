import CvDraftWizard from "./cvNewbie/CvDraftWizard";
import CvEntry from "./CvEntry";
import CvReview from "./CvReview";
import CvReviewWorkspace from "./CvReviewWorkspace";
import CvDesignControls from "./CvDesignControls";
import CvJobAiPanel from "./CvJobAiPanel";
import { PdfPreviewCard } from "./JobModal";

export default function CreateCvView({ viewModel }) {
  const {
    isNewbieCreateMode,
    cvTemplateId,
    onTemplateIdChange,
    cvOutputLanguage,
    onCvOutputLanguageChange,
    resumeText,
    onResumeTextChange,
    applicationContext,
    onApplicationContextChange,
    onNewbieDraftGenerated,
    cvReview,
    cvDraftState,
    pdfPreviewUrl,
    isPdfGenerating,
    isPdfDownloading,
    resolveTemplateThemeColor,
    onThemeColorChange,
    onShowProfileImageChange,
    onHipsterHeaderAlignChange,
    onHipsterHeaderTitleSizeChange,
    onHipsterHeaderSubtitleSizeChange,
    onUpdatePdfPreview,
    onDownloadPdf,
    unsyncedSaveCount,
    previewIsStale,
    saveState,
    onSave,
    pdfError,
    selectedModel,
    modelError,
    lmTimeout,
    onLmTimeoutChange,
    onCvDraftStateChange,
    onPreviewPayloadChange,
    onCvReviewProfileSaved,
    onUploadProfileImage,
    onClearProfileImage,
    isUploadingProfileImage,
    cvProfiles,
    profilesLoading,
    profilesError,
    selectedProfileId,
    onSelectedProfileIdChange,
    onProfileRowSelect,
    onDeleteProfiles,
    onDuplicateProfile,
    onDownloadProfilePdf,
    onRetryProfiles,
    onExportProfiles,
    onImportProfiles,
    onUpdateProfileCvText,
    onRemapProfileCvText,
    onCreateNewEntry,
    isCreatingProfileEntry,
    isLoadingProfile,
    isUpdatingProfileCvText,
    isRemappingProfileCvText,
    isProfileBulkActionBusy,
    remapProgress,
    cvEntryError,
    newProfileId,
    onNewProfileIdChange,
    draftProfileId,
    isDraftProfileActive,
    onBeforeStepLeave,
    onBackToLibrary,
    onStartNewCv,
    libraryRequest
  } = viewModel;
  const workspace = (navigation = {}) => (
    <CvReviewWorkspace
      wizardHeader={navigation.wizardHeader}
      key={cvReview?.canonical?.profile_id}
      profileId={cvReview ? cvReview.canonical?.profile_id || cvReview.initialProfileId || "Untitled CV" : ""}
      jobTitle={applicationContext.job_title}
      saveState={saveState}
      onSave={onSave}
      outputLanguage={cvOutputLanguage}
      onOutputLanguageChange={onCvOutputLanguageChange}
      profiles={cvProfiles}
      onSwitch={onProfileRowSelect}
      navigationBusy={isLoadingProfile || isCreatingProfileEntry || isProfileBulkActionBusy || saveState?.status === "saving"}
      onBack={isNewbieCreateMode && saveState?.hasChanges ? undefined : onBackToLibrary}
      onNew={onStartNewCv}
      {...navigation}
      pdfUrl={pdfPreviewUrl}
      isGenerating={isPdfGenerating}
      isDownloading={isPdfDownloading}
      onUpdatePreview={onUpdatePdfPreview}
      onDownload={onDownloadPdf}
      pendingPreviewSaveCount={unsyncedSaveCount}
      previewIsStale={previewIsStale}
      pdfError={pdfError}
      jobAi={<CvJobAiPanel
        outputLanguage={cvOutputLanguage || cvReview?.outputLanguage}
        key={cvReview?.canonical?.profile_id}
        profileId={cvReview?.canonical?.profile_id}
        cvData={cvDraftState?.sourceProfileId && cvDraftState.sourceProfileId === cvReview?.canonical?.profile_id
          ? cvDraftState.payload?.data : cvReview?.canonical?.data}
        profiles={cvProfiles}
        applicationContext={applicationContext}
        onApplicationContextChange={onApplicationContextChange}
        resumeText={resumeText}
        onResumeTextChange={onResumeTextChange}
        selectedModel={selectedModel}
        lmTimeout={lmTimeout}
        onLmTimeoutChange={onLmTimeoutChange}
        saveState={saveState}
        onCreateTailoredCopy={onRemapProfileCvText}
        busy={isRemappingProfileCvText || isLoadingProfile || saveState?.status === "saving"}
        error={cvEntryError}
      />}
      design={<CvDesignControls
        templateId={cvReview?.templateId || cvTemplateId}
        onTemplateIdChange={onTemplateIdChange}
        themeColor={resolveTemplateThemeColor(cvReview?.templateId || cvTemplateId || "awesomecv")}
        onThemeColorChange={onThemeColorChange}
        showProfileImage={applicationContext.show_profile_image !== false}
        onShowProfileImageChange={onShowProfileImageChange}
        hasProfileImage={Boolean(applicationContext.profile_image)}
        onUploadProfileImage={onUploadProfileImage}
        onClearProfileImage={onClearProfileImage}
        isUploadingProfileImage={isUploadingProfileImage}
        imageStatus={cvEntryError}
        hipsterHeaderAlign={applicationContext.header_text_align}
        onHipsterHeaderAlignChange={onHipsterHeaderAlignChange}
        hipsterHeaderTitleSize={applicationContext.header_title_size}
        onHipsterHeaderTitleSizeChange={onHipsterHeaderTitleSizeChange}
        hipsterHeaderSubtitleSize={applicationContext.header_subtitle_size}
        onHipsterHeaderSubtitleSizeChange={onHipsterHeaderSubtitleSizeChange}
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
          onUpdate={onUpdatePdfPreview}
          onDownload={onDownloadPdf}
          unsyncedSaveCount={unsyncedSaveCount}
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
            onDraftStateChange={onCvDraftStateChange}
            onPreviewPayloadChange={onPreviewPayloadChange}
            onProfileSaved={onCvReviewProfileSaved}
            onUploadProfileImage={onUploadProfileImage}
            onClearProfileImage={onClearProfileImage}
            isUploadingProfileImage={isUploadingProfileImage}
          />
        ) : null}
    </CvReviewWorkspace>
  );

  return (
    <div className="create-layout">
        {isNewbieCreateMode ? (
          <CvDraftWizard
            cvTemplateId={cvTemplateId}
            onTemplateIdChange={onTemplateIdChange}
            cvOutputLanguage={cvOutputLanguage}
            onCvOutputLanguageChange={onCvOutputLanguageChange}
            resumeText={resumeText}
            onResumeTextChange={onResumeTextChange}
            applicationContext={applicationContext}
            onApplicationContextChange={onApplicationContextChange}
            newProfileId={newProfileId}
            onDraftGenerated={onNewbieDraftGenerated}
            cvReview={cvReview}
            selectedModel={selectedModel}
            modelError={modelError}
            lmTimeout={lmTimeout}
            onBeforeStepLeave={onBeforeStepLeave}
            reviewContent={workspace}
          />
        ) : (
          <>
            <CvEntry
              cvProfiles={cvProfiles}
              profilesLoading={profilesLoading}
              profilesError={profilesError}
              selectedProfileId={selectedProfileId}
              onSelectedProfileIdChange={onSelectedProfileIdChange}
              onProfileRowSelect={onProfileRowSelect}
              onDeleteProfiles={onDeleteProfiles}
              onDuplicateProfile={onDuplicateProfile}
              onDownloadProfilePdf={onDownloadProfilePdf}
              onRetryProfiles={onRetryProfiles}
              onStartNewCv={onStartNewCv}
              libraryRequest={libraryRequest}
              onExportProfiles={onExportProfiles}
              onImportProfiles={onImportProfiles}
              onUpdateProfileCvText={onUpdateProfileCvText}
              onRemapProfileCvText={onRemapProfileCvText}
              onCreateNewEntry={onCreateNewEntry}
              isCreatingProfileEntry={isCreatingProfileEntry}
              isLoadingProfile={isLoadingProfile}
              isUpdatingProfileCvText={isUpdatingProfileCvText}
              isRemappingProfileCvText={isRemappingProfileCvText}
              isProfileBulkActionBusy={isProfileBulkActionBusy}
              remapProgress={remapProgress}
              cvEntryError={cvEntryError}
              cvTemplateId={cvTemplateId}
              onCvTemplateIdChange={onTemplateIdChange}
              cvOutputLanguage={cvOutputLanguage}
              onCvOutputLanguageChange={onCvOutputLanguageChange}
              applicationContext={applicationContext}
              onApplicationContextChange={onApplicationContextChange}
              resumeText={resumeText}
              onResumeTextChange={onResumeTextChange}
              newProfileId={newProfileId}
              onNewProfileIdChange={onNewProfileIdChange}
              draftProfileId={draftProfileId}
              isDraftProfileActive={isDraftProfileActive}
              activeProfileId={cvReview?.canonical?.profile_id}
              renderWorkspace={workspace}
              saveState={saveState}
              applicationContextDefaultCollapsed
              hideUpdateAction
            />
          </>
        )}
    </div>
  );
}
