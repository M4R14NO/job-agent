import { useCallback, useEffect, useRef, useState } from "react";
import { saveCvProfile } from "../api/llm";
import { buildSaveAndSwitchPayload } from "../workflow/profiles/profilePayloadUtils";

export const createEmptyCvDraftState = () => ({
  isDirty: false,
  diff: null,
  payload: null,
  sourceProfileId: "",
  targetProfileId: "",
  revision: 0,
  updatedAt: null
});

export default function useCreateCvWorkflowController({
  isCreateWorkflowMode,
  isManagingProfiles,
  isCvIdModalOpen,
  isSavingCvId,
  cvReview,
  cvPreviewPayload,
  cvThemeColors,
  applicationContext,
  resolveTemplateThemeColor,
  handleUpdatePdfPreview,
  cvDraftState,
  cvTemplateId,
  loadedProfileSnapshot,
  resumeText,
  normalizeHexColor,
  mergeProfileImageIntoData,
  buildApplicationContextDiff,
  setPendingPreviewSaveCount,
  upsertCvProfileInList,
  setLoadedProfileSnapshot,
  contextSnapshotFromProfile,
  setCvDraftState,
  previewDebounceMs = 5000,
  autosaveIntervalMs = 20000
}) {
  const pdfPreviewTimerRef = useRef(null);
  const pdfPreviewTemplateRef = useRef("");
  const hasRenderedPdfPreviewRef = useRef(false);
  const shouldAutoRenderCreatePreviewRef = useRef(false);
  const pdfPreviewStructureRef = useRef("");

  const autosaveTimerRef = useRef(null);
  const autosaveCallbackRef = useRef(null);
  const autosaveInFlightRef = useRef(false);
  const lastAutosaveSnapshotRef = useRef("");
  const [managedBaseline, setManagedBaseline] = useState(null);
  const latestAutosavePayloadRef = useRef(null);
  const [saveAttempt, setSaveAttempt] = useState({ profileId: "", status: "", error: "" });

  const shouldAutoRenderPdfPreview = !isCreateWorkflowMode && !isManagingProfiles;

  const resetCvDraftState = useCallback(() => {
    lastAutosaveSnapshotRef.current = "";
    setManagedBaseline(null);
    setSaveAttempt({ profileId: "", status: "", error: "" });
    setCvDraftState(createEmptyCvDraftState());
  }, [setCvDraftState]);

  const clearPreviewTracking = useCallback(() => {
    if (pdfPreviewTimerRef.current) {
      clearTimeout(pdfPreviewTimerRef.current);
      pdfPreviewTimerRef.current = null;
    }
    hasRenderedPdfPreviewRef.current = false;
    pdfPreviewTemplateRef.current = "";
    pdfPreviewStructureRef.current = "";
    shouldAutoRenderCreatePreviewRef.current = false;
  }, []);

  const preparePreviewForReview = useCallback((templateId) => {
    if (pdfPreviewTimerRef.current) {
      clearTimeout(pdfPreviewTimerRef.current);
      pdfPreviewTimerRef.current = null;
    }
    hasRenderedPdfPreviewRef.current = false;
    pdfPreviewTemplateRef.current = templateId || "awesomecv";
    pdfPreviewStructureRef.current = "";
  }, []);

  const requestOneTimeCreatePreviewRender = useCallback(() => {
    shouldAutoRenderCreatePreviewRef.current = true;
  }, []);

  const setAutosaveSnapshotFromPayload = useCallback((payload) => {
    if (!payload) return;
    lastAutosaveSnapshotRef.current = JSON.stringify(payload);
  }, []);

  const buildAutosavePayload = useCallback(() => {
    if (!cvDraftState?.payload) return null;

    const templateId = cvReview?.templateId || cvTemplateId || cvDraftState.payload.template_id || "awesomecv";
    const profileId = cvDraftState.payload.profile_id
      || cvDraftState.targetProfileId
      || cvReview?.canonical?.profile_id
      || "";
    if (!profileId) return null;

    const currentRevision = loadedProfileSnapshot.revision
      || cvDraftState.revision
      || cvDraftState.payload.revision
      || 0;

    if (isManagingProfiles) {
      const existing = cvReview?.canonical;
      if (!existing?.profile_id || cvDraftState.sourceProfileId !== existing.profile_id) return null;
      return buildSaveAndSwitchPayload({
        existing: { ...existing, revision: currentRevision },
        basePayload: { ...cvDraftState.payload, template_id: templateId },
        currentProfileId: existing.profile_id,
        applicationContext,
        resumeText,
        normalizeHexColorFn: normalizeHexColor,
        mergeProfileImageIntoDataFn: mergeProfileImageIntoData
      });
    }

    return {
      ...cvDraftState.payload,
      profile_id: profileId,
      revision: currentRevision,
      template_id: templateId,
      company: applicationContext.company || null,
      application_status: applicationContext.application_status || null,
      application_date: applicationContext.application_date || null,
      job_title: applicationContext.job_title || null,
      job_description: applicationContext.job_description || null,
      job_url: applicationContext.job_url || null,
      theme_color: normalizeHexColor(applicationContext.theme_color, null),
      show_profile_image: applicationContext.show_profile_image !== false,
      header_text_align: applicationContext.header_text_align || "right",
      header_title_size: applicationContext.header_title_size || "Huge",
      header_subtitle_size: applicationContext.header_subtitle_size || "Large",
      audit: {
        ...(cvDraftState.payload.audit || {}),
        raw_resume_text: resumeText
      },
      data: mergeProfileImageIntoData(cvDraftState.payload.data || {}, applicationContext.profile_image)
    };
  }, [
    applicationContext,
    cvDraftState,
    cvReview,
    cvTemplateId,
    isManagingProfiles,
    loadedProfileSnapshot.revision,
    mergeProfileImageIntoData,
    normalizeHexColor,
    resumeText
  ]);

  const syncAutosaveSnapshotFromCurrentPayload = useCallback(() => {
    const payload = buildAutosavePayload();
    if (!payload) return;
    setAutosaveSnapshotFromPayload(payload);
  }, [buildAutosavePayload, setAutosaveSnapshotFromPayload]);

  latestAutosavePayloadRef.current = buildAutosavePayload();

  const autosaveProfile = useCallback(async () => {
    if ((!isCreateWorkflowMode && !isManagingProfiles) || isCvIdModalOpen || isSavingCvId) return false;
    if (!isManagingProfiles && !lastAutosaveSnapshotRef.current
      && !cvDraftState?.isDirty && !buildApplicationContextDiff().hasChanges) return false;

    const payload = buildAutosavePayload();
    if (!payload || !payload.profile_id) return false;

    const snapshot = JSON.stringify(payload);
    if (snapshot === (isManagingProfiles ? managedBaseline?.snapshot : lastAutosaveSnapshotRef.current)) return false;
    if (autosaveInFlightRef.current) return false;

    autosaveInFlightRef.current = true;
    setSaveAttempt({ profileId: payload.profile_id, status: "saving", error: "" });
    try {
      const saved = await saveCvProfile(payload.profile_id, payload);
      lastAutosaveSnapshotRef.current = JSON.stringify({ ...payload, revision: saved.revision });
      if (isManagingProfiles) {
        setManagedBaseline({ canonical: cvReview.canonical, snapshot: lastAutosaveSnapshotRef.current });
      }
      upsertCvProfileInList(saved);
      if (latestAutosavePayloadRef.current?.profile_id !== payload.profile_id) return true;

      const changedDuringSave = JSON.stringify(latestAutosavePayloadRef.current) !== snapshot;
      setPendingPreviewSaveCount((prev) => prev + 1);
      setLoadedProfileSnapshot(contextSnapshotFromProfile(saved));
      setCvDraftState((prev) => (prev ? {
        ...prev,
        revision: saved.revision,
        payload: prev.payload ? { ...prev.payload, revision: saved.revision } : prev.payload,
        isDirty: changedDuringSave
      } : prev));
      setSaveAttempt({ profileId: payload.profile_id, status: "saved", error: "" });
      return true;
    } catch (err) {
      setSaveAttempt({
        profileId: payload.profile_id,
        status: "error",
        error: err instanceof Error ? err.message : "Could not save your CV."
      });
      return false;
    } finally {
      autosaveInFlightRef.current = false;
    }
  }, [
    buildApplicationContextDiff,
    buildAutosavePayload,
    contextSnapshotFromProfile,
    cvDraftState?.isDirty,
    cvReview,
    isCreateWorkflowMode,
    isManagingProfiles,
    isCvIdModalOpen,
    isSavingCvId,
    managedBaseline,
    setCvDraftState,
    setLoadedProfileSnapshot,
    setPendingPreviewSaveCount,
    upsertCvProfileInList
  ]);

  const handleCreateStepLeave = useCallback(({ from, to }) => {
    if (!cvReview?.canonical?.profile_id) return;
    if (from === to) return;
    autosaveProfile();
  }, [autosaveProfile, cvReview?.canonical?.profile_id]);

  useEffect(() => {
    if (!cvPreviewPayload || !cvReview) return undefined;
    if (!shouldAutoRenderPdfPreview) return undefined;

    const activeTemplateId = cvReview.templateId || "awesomecv";
    const activeThemeColor = resolveTemplateThemeColor(activeTemplateId);
    const templateChanged = Boolean(pdfPreviewTemplateRef.current) && pdfPreviewTemplateRef.current !== activeTemplateId;

    const structureSignature = JSON.stringify({
      sections: cvPreviewPayload.sections || {},
      photo: cvPreviewPayload.photo || null,
      show_profile_image: applicationContext?.show_profile_image !== false,
      theme_color: activeThemeColor,
      header_text_align: applicationContext?.header_text_align || "right",
      header_title_size: applicationContext?.header_title_size || "Huge",
      header_subtitle_size: applicationContext?.header_subtitle_size || "Large",
      section_order: cvPreviewPayload.section_order || [],
      sidebar_section_order: cvPreviewPayload.sidebar_section_order || [],
      main_section_order: cvPreviewPayload.main_section_order || [],
      experience_len: (cvPreviewPayload.experience || []).length,
      education_len: (cvPreviewPayload.education || []).length,
      skills_len: (cvPreviewPayload.skills || []).length,
      volunteer_len: (cvPreviewPayload.volunteer || []).length,
      honors_len: (cvPreviewPayload.honors || []).length,
      certificates_len: (cvPreviewPayload.certificates || []).length,
      writings_len: (cvPreviewPayload.writings || []).length,
      languages_len: (cvPreviewPayload.languages || []).length,
      interests_len: (cvPreviewPayload.interests || []).length
    });
    const structureChanged = Boolean(pdfPreviewStructureRef.current) && pdfPreviewStructureRef.current !== structureSignature;

    const shouldRenderImmediately = !hasRenderedPdfPreviewRef.current || templateChanged || structureChanged;
    pdfPreviewTemplateRef.current = activeTemplateId;
    pdfPreviewStructureRef.current = structureSignature;

    if (pdfPreviewTimerRef.current) {
      clearTimeout(pdfPreviewTimerRef.current);
      pdfPreviewTimerRef.current = null;
    }

    if (shouldRenderImmediately) {
      hasRenderedPdfPreviewRef.current = true;
      handleUpdatePdfPreview();
      return undefined;
    }

    pdfPreviewTimerRef.current = setTimeout(() => {
      hasRenderedPdfPreviewRef.current = true;
      handleUpdatePdfPreview();
    }, previewDebounceMs);

    return () => {
      if (pdfPreviewTimerRef.current) {
        clearTimeout(pdfPreviewTimerRef.current);
        pdfPreviewTimerRef.current = null;
      }
    };
  }, [
    applicationContext?.header_subtitle_size,
    applicationContext?.header_text_align,
    applicationContext?.header_title_size,
    applicationContext?.show_profile_image,
    applicationContext?.theme_color,
    cvPreviewPayload,
    cvReview,
    cvThemeColors,
    handleUpdatePdfPreview,
    previewDebounceMs,
    resolveTemplateThemeColor,
    shouldAutoRenderPdfPreview
  ]);

  useEffect(() => {
    if (shouldAutoRenderPdfPreview) return;
    if (!shouldAutoRenderCreatePreviewRef.current) return;
    if (!cvReview || !cvPreviewPayload) return;
    shouldAutoRenderCreatePreviewRef.current = false;
    handleUpdatePdfPreview();
  }, [cvPreviewPayload, cvReview, handleUpdatePdfPreview, shouldAutoRenderPdfPreview]);

  useEffect(() => {
    if (!cvDraftState?.payload) return;
    if (isManagingProfiles) return;
    if (lastAutosaveSnapshotRef.current) return;
    if (cvDraftState.isDirty || buildApplicationContextDiff().hasChanges) return;

    const snapshotPayload = buildAutosavePayload();
    if (!snapshotPayload) return;

    const snapshot = JSON.stringify(snapshotPayload);
    if (snapshot && snapshot !== lastAutosaveSnapshotRef.current) {
      lastAutosaveSnapshotRef.current = snapshot;
    }
  }, [applicationContext, buildApplicationContextDiff, buildAutosavePayload, cvDraftState, isManagingProfiles, resumeText]);

  autosaveCallbackRef.current = autosaveProfile;

  useEffect(() => {
    if (!isCreateWorkflowMode || !cvReview?.canonical?.profile_id) {
      if (autosaveTimerRef.current) {
        clearInterval(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      return undefined;
    }

    if (autosaveTimerRef.current) {
      clearInterval(autosaveTimerRef.current);
    }

    autosaveTimerRef.current = setInterval(() => {
      autosaveCallbackRef.current();
    }, autosaveIntervalMs);

    return () => {
      if (autosaveTimerRef.current) {
        clearInterval(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
    };
  }, [autosaveIntervalMs, cvReview?.canonical?.profile_id, isCreateWorkflowMode]);

  useEffect(() => () => {
    if (pdfPreviewTimerRef.current) {
      clearTimeout(pdfPreviewTimerRef.current);
      pdfPreviewTimerRef.current = null;
    }
    if (autosaveTimerRef.current) {
      clearInterval(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
  }, []);

  const currentPayload = latestAutosavePayloadRef.current;
  const currentProfileId = cvReview?.canonical?.profile_id || "";
  const currentSnapshot = currentPayload && JSON.stringify(currentPayload);
  const hasBaseline = managedBaseline?.canonical === cvReview?.canonical;
  useEffect(() => {
    // The editor normalizes older CVs. Compare edits to that first normalized version.
    if (isManagingProfiles && currentSnapshot && !hasBaseline) {
      setManagedBaseline({ canonical: cvReview.canonical, snapshot: currentSnapshot });
    }
  }, [isManagingProfiles, currentSnapshot, hasBaseline, cvReview]);
  const hasChanges = Boolean(currentPayload) && (isManagingProfiles
    ? hasBaseline && currentSnapshot !== managedBaseline.snapshot
    : currentSnapshot !== lastAutosaveSnapshotRef.current
      && (Boolean(lastAutosaveSnapshotRef.current) || Boolean(cvDraftState?.isDirty) || buildApplicationContextDiff().hasChanges));
  const activeAttempt = saveAttempt.profileId === currentProfileId ? saveAttempt : null;
  const saveState = {
    status: activeAttempt?.status === "saving" ? "saving"
      : activeAttempt?.status === "error" ? "error"
        : hasChanges ? "pending"
          : loadedProfileSnapshot.revision > 0 || cvReview?.canonical?.revision > 0 ? "saved" : "unsaved",
    hasChanges,
    canSave: Boolean(currentPayload?.profile_id) && (hasChanges || activeAttempt?.status === "error"),
    error: activeAttempt?.error || ""
  };

  return {
    autosaveProfile,
    saveState,
    clearPreviewTracking,
    handleCreateStepLeave,
    preparePreviewForReview,
    requestOneTimeCreatePreviewRender,
    setAutosaveSnapshotFromPayload,
    syncAutosaveSnapshotFromCurrentPayload,
    resetCvDraftState
  };
}
