import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Download, PencilLine, Plus, Sparkles, Tag, Trash2, Upload } from "lucide-react";
import { Button, Progress, Spinner } from "@chakra-ui/react";
import CvProfileList from "./CvProfileList";
import Applications from "./Applications";
import { buildNextVersionedProfileId } from "../workflow/profiles/profileIdUtils";
import CvIdModal from "./CvIdModal";
import { CV_OUTPUT_LANGUAGES } from "../constants/outputLanguages";

const EXAMPLE_CV_TEXT = `PROFILE
Name: Alex Rivers
Headline: Senior Machine Learning Engineer | Applied AI Systems
Summary: 8+ years delivering production AI systems, MLOps workflows, and measurable product impact.

CONTACT
Email: alex.rivers@example.com
Phone: +49 151 0000 0000
Location: Munich, Germany
Links: github.com/alexrivers, linkedin.com/in/alexrivers

EXPERIENCE
2022-01 to Present | Principal ML Engineer | Northstar AI GmbH | Munich, Germany
- Led retrieval and ranking platform serving 2M+ requests/day with 99.95% uptime.
- Improved recommendation CTR by 18% through hybrid embedding plus keyword architecture.
- Mentored 6 engineers and established model release quality gates.

2019-04 to 2021-12 | Senior Data Scientist | Helios Analytics | Berlin, Germany
- Built forecasting services that reduced inventory misses by 24%.
- Introduced feature store conventions and model registry governance.

EDUCATION
M.Sc. Computer Science | Technical University of Munich | 2018
B.Sc. Information Engineering | University of Stuttgart | 2016

SKILLS
Machine Learning: ranking systems, NLP, recommendation systems, experimentation
Programming: Python, TypeScript, SQL, Bash
Platforms: AWS, Docker, Kubernetes, Airflow, Postgres

LANGUAGES
German (C1), English (C2), Spanish (B1)

VOLUNTEER
Mentor | Data4Good Munich | 2021-Present
- Run monthly workshops on practical ML project setup.

HONORS
Top 10 Finalist | European ML Challenge | 2023
Dean's List | TU Munich | 2016-2018

CERTIFICATES
AWS Certified Machine Learning Specialty | AWS | 2024
TensorFlow Developer Certificate | Google | 2022

WRITING
"Efficient Ranking with Hybrid Signals" | Applied AI Review | 2024
"Reliable Offline Evaluation in Recommenders" | MLOps Journal | 2023

INTERESTS
Trail running, analog photography, open-source developer tooling

STRENGTHS
Cross-functional leadership, system thinking, pragmatic delivery

HOBBIES
Rock climbing, chess, espresso brewing

PROJECTS
Open-source feature drift monitor for tabular models (github.com/alexrivers/drift-watch)`;

export default function CvEntry({
  cvProfiles,
  profilesLoading,
  activeProfileId,
  saveState,
  renderWorkspace,
  profilesError,
  selectedProfileId,
  onSelectedProfileIdChange,
  onProfileRowSelect,
  onUpdateProfileCvText,
  onRemapProfileCvText,
  onDeleteProfiles,
  onDuplicateProfile,
  onDownloadProfilePdf,
  onRetryProfiles,
  onStartNewCv,
  libraryRequest,
  onExportProfiles,
  onImportProfiles,
  onCreateNewEntry,
  isCreatingProfileEntry,
  isLoadingProfile,
  isUpdatingProfileCvText,
  isRemappingProfileCvText,
  isProfileBulkActionBusy = false,
  remapProgress,
  cvEntryError,
  cvTemplateId,
  onCvTemplateIdChange,
  cvOutputLanguage,
  onCvOutputLanguageChange,
  applicationContext,
  onApplicationContextChange,
  resumeText,
  onResumeTextChange,
  newProfileId,
  onNewProfileIdChange,
  draftProfileId,
  isDraftProfileActive,
  contextMode = "create",
  hideUpdateAction = false,
  hideTailorAction = false,
  hideTailorProgress = false,
  tailorActionDisabled,
  applicationContextDefaultCollapsed = false,
  collapsible = false,
  defaultCollapsed = false,
  autoCollapseOnScroll = false,
  remapSuggestionBuilder,
  tailorContext = null
}) {
  const isJobMode = contextMode === "job";
  const setupEyebrow = "CV generation";
  const setupTitle = "Application context";
  const busy = isLoadingProfile || isCreatingProfileEntry || isRemappingProfileCvText
    || isProfileBulkActionBusy || saveState?.status === "saving";
  const [showExampleCvText, setShowExampleCvText] = useState(false);
  const [remapDialogOpen, setRemapDialogOpen] = useState(false);
  const [remapProfileName, setRemapProfileName] = useState("");
  const [newEntryDialogOpen, setNewEntryDialogOpen] = useState(false);
  const [newEntryDialogMode, setNewEntryDialogMode] = useState("create-and-save");
  const [newEntryProfileName, setNewEntryProfileName] = useState("");
  const [newEntryError, setNewEntryError] = useState("");
  const [profileBrowserOpen, setProfileBrowserOpen] = useState(isJobMode);
  const [showApplications, setShowApplications] = useState(false);
  const openDocument = (profile) => {
    setTailorProfileId("");
    if (!isJobMode && activeProfileId === profile.profile_id) setProfileBrowserOpen(false);
    else onProfileRowSelect(profile);
  };
  const [tailorProfileId, setTailorProfileId] = useState("");
  const [applicationContextOpen, setApplicationContextOpen] = useState(!applicationContextDefaultCollapsed);
  const [entryCollapsed, setEntryCollapsed] = useState(defaultCollapsed);
  const [selectedProfileIds, setSelectedProfileIds] = useState(new Set());
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeletingProfiles, setIsDeletingProfiles] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importPreview, setImportPreview] = useState(null);
  const [overwriteOnImport, setOverwriteOnImport] = useState(true);
  const [importError, setImportError] = useState("");
  const [isImportingProfiles, setIsImportingProfiles] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const actionsMenuButtonRef = useRef(null);
  const actionsMenuContainerRef = useRef(null);
  const importFileInputRef = useRef(null);

  useEffect(() => {
    if (!isJobMode) {
      setProfileBrowserOpen(false);
      setApplicationContextOpen(false);
      setSelectedProfileIds(new Set());
    }
  }, [activeProfileId, isJobMode]);

  useEffect(() => {
    if (!isJobMode && libraryRequest) setProfileBrowserOpen(true);
  }, [libraryRequest, isJobMode]);

  const profilesWithDraft = useMemo(() => {
    if (!isDraftProfileActive || !draftProfileId) return cvProfiles;
    const hasRealProfile = cvProfiles.some((profile) => profile.profile_id === draftProfileId);
    if (hasRealProfile) return cvProfiles;
    const now = new Date().toISOString();
    const draftProfile = {
      profile_id: draftProfileId,
      company: applicationContext.company || "",
      application_status: applicationContext.application_status || "",
      job_title: applicationContext.job_title || "",
      template_id: cvTemplateId || "awesomecv",
      revision: 0,
      updated_at: now,
      created_at: now,
      section_order: [],
      sidebar_section_order: [],
      main_section_order: [],
      data: {},
      __isDraftEntry: true
    };
    return [draftProfile, ...cvProfiles];
  }, [
    cvProfiles,
    isDraftProfileActive,
    draftProfileId,
    applicationContext.company,
    applicationContext.application_status,
    applicationContext.job_title,
    cvTemplateId
  ]);

  const selectedProfile = useMemo(
    () => profilesWithDraft.find((profile) => profile.profile_id === selectedProfileId) || null,
    [profilesWithDraft, selectedProfileId]
  );

  const persistedProfileIdSet = useMemo(
    () => new Set(cvProfiles.map((profile) => profile.profile_id)),
    [cvProfiles]
  );

  const hasPersistedSelectedProfile = useMemo(
    () => cvProfiles.some((profile) => profile.profile_id === selectedProfileId),
    [cvProfiles, selectedProfileId]
  );
  const canSaveProfile = hasPersistedSelectedProfile || Boolean(String(newProfileId || "").trim());

  const remapTargetExists = useMemo(
    () => cvProfiles.some((profile) => profile.profile_id === remapProfileName.trim()),
    [cvProfiles, remapProfileName]
  );

  const selectedPersistedProfileIds = useMemo(
    () => Array.from(selectedProfileIds).filter((id) => persistedProfileIdSet.has(id)),
    [selectedProfileIds, persistedProfileIdSet]
  );

  useEffect(() => {
    if (defaultCollapsed) {
      setEntryCollapsed(true);
    }
  }, [defaultCollapsed]);

  useEffect(() => {
    setSelectedProfileIds((prev) => {
      const next = new Set();
      prev.forEach((id) => {
        if (persistedProfileIdSet.has(id)) {
          next.add(id);
        }
      });
      return next;
    });
  }, [persistedProfileIdSet]);

  useEffect(() => {
    if (!collapsible || !autoCollapseOnScroll || entryCollapsed) return;
    if (applicationContextOpen || profileBrowserOpen) return;

    const onScroll = () => {
      if (window.scrollY > 260) {
        setEntryCollapsed(true);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [
    collapsible,
    autoCollapseOnScroll,
    entryCollapsed,
    applicationContextOpen,
    profileBrowserOpen
  ]);

  useEffect(() => {
    if (!actionsMenuOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (!actionsMenuContainerRef.current?.contains(event.target)) {
        setActionsMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key !== "Escape") return;
      setActionsMenuOpen(false);
      actionsMenuButtonRef.current?.focus();
    };

    window.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [actionsMenuOpen]);

  const openNewEntryDialog = (mode = "create-and-save") => {
    setNewEntryDialogMode(mode);
    const defaultName = mode === "assign-id" ? String(newProfileId || "").trim() : "";
    setNewEntryProfileName(defaultName);
    setNewEntryError("");
    setNewEntryDialogOpen(true);
  };

  const buildVersionedIdSuggestion = (profileId) => buildNextVersionedProfileId({
    profileId,
    existingIds: Array.from(persistedProfileIdSet)
  });

  const handleConfirmCreateEntry = async () => {
    const requestedName = newEntryProfileName.trim();
    if (!requestedName) {
      setNewEntryError("CV id is required.");
      return;
    }

    if (newEntryDialogMode === "assign-id") {
      if (persistedProfileIdSet.has(requestedName)) {
        const suggestion = buildVersionedIdSuggestion(requestedName);
        setNewEntryProfileName(suggestion);
        setNewEntryError(`CV id '${requestedName}' already exists. Try '${suggestion}'.`);
        return;
      }
      onSelectedProfileIdChange("");
      onNewProfileIdChange?.(requestedName);
      setNewEntryDialogOpen(false);
      setNewEntryError("");
      return;
    }

    try {
      await onCreateNewEntry?.({ profileName: requestedName });
      setNewEntryDialogOpen(false);
      setNewEntryError("");
    } catch (err) {
      setNewEntryError(err instanceof Error ? err.message : "Failed to create profile");
    }
  };

  const handleSaveProfileClick = () => {
    if (canSaveProfile) {
      onUpdateProfileCvText?.();
      return;
    }
    openNewEntryDialog("assign-id");
  };

  const openRemapDialog = () => {
    const defaultSuggested = hasPersistedSelectedProfile
      ? buildVersionedIdSuggestion(selectedProfileId)
      : (newProfileId.trim() || "");
    const suggested = typeof remapSuggestionBuilder === "function"
      ? (remapSuggestionBuilder({
        defaultSuggested,
        selectedProfile,
        selectedProfileId,
        newProfileId,
        hasPersistedSelectedProfile,
        applicationContext
      }) || defaultSuggested)
      : defaultSuggested;
    setRemapProfileName(suggested);
    setRemapDialogOpen(true);
  };

  const handleConfirmRemap = () => {
    const targetProfileId = remapProfileName.trim();
    if (!targetProfileId) return;
    onRemapProfileCvText?.({
      targetProfileId,
      allowOverwrite: remapTargetExists
    });
    setRemapDialogOpen(false);
  };


  useEffect(() => {
    if (applicationContextDefaultCollapsed) {
      setApplicationContextOpen(false);
    }
  }, [applicationContextDefaultCollapsed]);

  const handleExportSelectedProfiles = async () => {
    if (!selectedPersistedProfileIds.length) return;
    await onExportProfiles?.(selectedPersistedProfileIds);
  };

  const handleExportAllProfiles = async () => {
    const allIds = cvProfiles.map((profile) => profile.profile_id).filter(Boolean);
    if (!allIds.length) return;
    await onExportProfiles?.(allIds);
  };

  const handleConfirmDeleteProfiles = async () => {
    if (!selectedPersistedProfileIds.length) {
      setDeleteDialogOpen(false);
      return;
    }
    setIsDeletingProfiles(true);
    try {
      await onDeleteProfiles?.(selectedPersistedProfileIds);
      setSelectedProfileIds(new Set());
      setDeleteDialogOpen(false);
    } finally {
      setIsDeletingProfiles(false);
    }
  };

  const resolveImportedProfileId = (profile) =>
    String(
      profile?.profile_id
      || profile?.profileId
      || profile?.id
      || profile?.name
      || ""
    ).trim();

  const collectImportCandidates = (payload) => {
    const candidates = [];
    const visited = new Set();

    const walk = (node, depth = 0) => {
      if (!node || depth > 5) return;
      if (typeof node !== "object") return;
      if (visited.has(node)) return;
      visited.add(node);

      if (Array.isArray(node)) {
        node.forEach((entry) => walk(entry, depth + 1));
        return;
      }

      const unwrapped = node.profile && typeof node.profile === "object"
        ? node.profile
        : node;

      const looksLikeProfile = Boolean(
        unwrapped.profile_id
        || unwrapped.profileId
        || (unwrapped.id && (unwrapped.revision != null || unwrapped.data || unwrapped.template_id))
      );
      if (looksLikeProfile) {
        candidates.push(unwrapped);
      }

      [
        node.profiles,
        node.items,
        node.entries,
        node.data,
        node.payload,
        node.export,
        node.value
      ].forEach((child) => {
        if (child && typeof child === "object") {
          walk(child, depth + 1);
        }
      });

      if (node.profiles && !Array.isArray(node.profiles) && typeof node.profiles === "object") {
        Object.values(node.profiles).forEach((child) => {
          if (child && typeof child === "object") {
            walk(child, depth + 1);
          }
        });
      }
    };

    walk(payload, 0);
    return candidates;
  };

  const openImportDialogFromFile = async (file) => {
    if (!file) return;
    setImportError("");
    try {
      const content = await file.text();
      const parsed = JSON.parse(content);
      const importedProfiles = collectImportCandidates(parsed);
      if (!importedProfiles.length) {
        setImportError("No profiles found in this JSON file.");
        return;
      }

      const deduplicated = new Map();
      importedProfiles.forEach((profile) => {
        const profileId = resolveImportedProfileId(profile);
        if (!profileId) return;
        deduplicated.set(profileId, { ...profile, profile_id: profileId });
      });

      const profiles = Array.from(deduplicated.values());
      if (!profiles.length) {
        setImportError("No valid profile entries with profile_id were found.");
        return;
      }

      const existingCount = profiles.filter((profile) => persistedProfileIdSet.has(profile.profile_id)).length;
      setImportPreview({
        profiles,
        totalInFile: importedProfiles.length,
        validCount: profiles.length,
        duplicateCount: importedProfiles.length - profiles.length,
        existingCount,
        newCount: profiles.length - existingCount
      });
      setOverwriteOnImport(true);
      setImportDialogOpen(true);
    } catch (_err) {
      setImportError("Invalid JSON file. Please choose a valid profile export.");
    }
  };

  const handleImportFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    await openImportDialogFromFile(file);
  };

  const handleConfirmImportProfiles = async () => {
    if (!importPreview?.profiles?.length) {
      setImportDialogOpen(false);
      return;
    }
    setIsImportingProfiles(true);
    setImportError("");
    try {
      await onImportProfiles?.({
        profiles: importPreview.profiles,
        overwriteExisting: overwriteOnImport
      });
      setImportDialogOpen(false);
      setImportPreview(null);
      setSelectedProfileIds(new Set());
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Failed to import profiles.");
    } finally {
      setIsImportingProfiles(false);
    }
  };

  const renderProfileActionsDropdown = () => (
    <div className="cv-actions-dropdown" ref={actionsMenuContainerRef}>
      <Button
        ref={actionsMenuButtonRef}
        type="button"
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() => setActionsMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={actionsMenuOpen}
      >
        Actions
        <ChevronDown size={14} />
      </Button>
      {actionsMenuOpen ? (
        <div className="cv-actions-dropdown-menu" role="menu">
          {isJobMode && !hideUpdateAction && (
            <button type="button" className="cv-actions-menu-item" role="menuitem"
              onClick={() => { openNewEntryDialog("assign-id"); setActionsMenuOpen(false); }}>
              <Plus size={14} /> New profile
            </button>
          )}
          <button
            type="button"
            className="cv-actions-menu-item"
            onClick={() => {
              handleExportAllProfiles();
              setActionsMenuOpen(false);
            }}
            disabled={isProfileBulkActionBusy || !cvProfiles.length}
            role="menuitem"
          >
            <Download size={14} />
            Export all
          </button>
          <button
            type="button"
            className="cv-actions-menu-item"
            onClick={() => {
              importFileInputRef.current?.click();
              setActionsMenuOpen(false);
            }}
            disabled={isProfileBulkActionBusy || saveState?.hasChanges}
            role="menuitem"
          >
            <Upload size={14} />
            Import JSON
          </button>
          {selectedPersistedProfileIds.length ? (
            <button
              type="button"
              className="cv-actions-menu-item"
              onClick={() => {
                handleExportSelectedProfiles();
                setActionsMenuOpen(false);
              }}
              disabled={isProfileBulkActionBusy}
              role="menuitem"
            >
              <Download size={14} />
              Export selected
            </button>
          ) : null}
          {selectedPersistedProfileIds.length ? (
            <button
              type="button"
              className="cv-actions-menu-item is-danger"
              onClick={() => {
                setDeleteDialogOpen(true);
                setActionsMenuOpen(false);
              }}
              disabled={isProfileBulkActionBusy || (saveState?.hasChanges && selectedProfileIds.has(activeProfileId))}
              role="menuitem"
            >
              <Trash2 size={14} />
              Delete selected
            </button>
          ) : null}
        </div>
      ) : null}
      <input
        ref={importFileInputRef}
        type="file"
        accept="application/json"
        style={{ display: "none" }}
        onChange={handleImportFileChange}
      />
    </div>
  );

  if (collapsible && entryCollapsed) {
    return (
      <div className={`cv-entry${isJobMode ? " is-job-mode" : ""}`}>
        <button
          type="button"
          className="cv-entry-header cv-entry-header-toggle"
          onClick={() => setEntryCollapsed(false)}
          aria-label="Open profile setup"
        >
          <div>
            <p className="eyebrow">{setupEyebrow}</p>
            <h3>{setupTitle}</h3>
            <p className="helper">
              {selectedProfileId
                ? `Active profile: ${selectedProfileId}`
                : "Profile setup is hidden to keep focus on preview and editing."}
            </p>
          </div>
          <span className="sub-card-toggle-indicator">
            <ChevronRight size={15} />
            <span>Open setup</span>
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className={`cv-entry${isJobMode ? " is-job-mode" : ""}${activeProfileId && renderWorkspace && !profileBrowserOpen ? " has-workspace" : ""}`}>
      {!isJobMode && (!(activeProfileId && renderWorkspace) || profileBrowserOpen) ? (
        <div className="cv-library-header">
          <h2>My CVs</h2>
          {activeProfileId && (
            <Button size="sm" variant="outline" aria-expanded={profileBrowserOpen}
              onClick={() => setProfileBrowserOpen(!profileBrowserOpen)}>
              {profileBrowserOpen ? "Back to editor" : "Switch CV"}
            </Button>
          )}
          <Button size="sm" colorPalette="blue" disabled={busy || saveState?.hasChanges}
            onClick={() => onStartNewCv ? onStartNewCv() : openNewEntryDialog()}>
            <Plus size={16} /> New CV
          </Button>
        </div>
      ) : !isJobMode ? null : collapsible ? (
        <button
          type="button"
          className="cv-entry-header cv-entry-header-toggle"
          onClick={() => setEntryCollapsed(true)}
          aria-label="Hide profile setup"
        >
          <div>
            <p className="eyebrow">{setupEyebrow}</p>
            <h3>{setupTitle}</h3>
            <p className="helper">
              Review context and tailor against this job.
            </p>
          </div>
          <span className="sub-card-toggle-indicator">
            <ChevronDown size={15} />
            <span>Hide setup</span>
          </span>
        </button>
      ) : (
        <div className="cv-entry-header">
          <div>
            <p className="eyebrow">{setupEyebrow}</p>
            <h3>{setupTitle}</h3>
            <p className="helper">
              Choose a source CV for this job.
            </p>
          </div>
        </div>
      )}

      <div className="cv-entry-panel">
        {saveState?.hasChanges && (!renderWorkspace || profileBrowserOpen || applicationContextOpen) && <p className="helper">Save your changes before creating a new CV or tailoring a copy.</p>}
        {(!isJobMode || profileBrowserOpen) && (
          <div hidden={!isJobMode && Boolean(activeProfileId) && !profileBrowserOpen}>
          {!isJobMode && <div className="cv-library-views" role="group" aria-label="My CVs views">
            <Button variant={showApplications ? "ghost" : "subtle"} aria-pressed={!showApplications}
              onClick={() => setShowApplications(false)}>Documents</Button>
            <Button variant={showApplications ? "subtle" : "ghost"} aria-pressed={showApplications}
              onClick={() => setShowApplications(true)}>Applications</Button>
          </div>}
          {!isJobMode && showApplications && <Applications profiles={cvProfiles} loading={profilesLoading}
            error={profilesError} onRetry={onRetryProfiles} onOpen={openDocument} disabled={busy} />}
          <div hidden={!isJobMode && showApplications}>
          <CvProfileList
            profiles={profilesWithDraft}
            loading={profilesLoading}
            error={profilesError}
            onRetry={onRetryProfiles}
            activeId={isJobMode ? selectedProfileId : activeProfileId}
            onOpen={openDocument}
            onDownload={!isJobMode ? onDownloadProfilePdf : undefined}
            onDuplicate={!isJobMode ? onDuplicateProfile : undefined}
            copyDisabled={saveState?.hasChanges}
            onTailor={!isJobMode ? (profile) => {
              setTailorProfileId(profile.profile_id);
              if (activeProfileId === profile.profile_id) setProfileBrowserOpen(false);
              else onProfileRowSelect(profile);
            } : undefined}
            disabled={busy}
            selectedIds={selectedProfileIds}
            setSelectedIds={setSelectedProfileIds}
            actions={renderProfileActionsDropdown()}
          />
          </div>
          </div>
        )}
        {isLoadingProfile && <p role="status">Opening CV...</p>}
        {(isJobMode || activeProfileId) && !renderWorkspace && (
          <>
            <div className="sub-card" style={{ marginTop: 4 }} hidden={Boolean(renderWorkspace && !applicationContextOpen)}>
              <div className="sub-card-header">
                <button
                  type="button"
                  className="sub-card-toggle"
                  onClick={() => setApplicationContextOpen((prev) => !prev)}
                  aria-expanded={applicationContextOpen}
                >
                  <strong>{isJobMode ? "Application context" : "Job details & AI tailoring (optional)"}</strong>
                  <span className="sub-card-toggle-indicator">
                    {applicationContextOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    <span>{applicationContextOpen ? "Collapse" : "Expand"}</span>
                  </span>
                </button>
              </div>
              {applicationContextOpen ? (
                <>
                  <p className="helper">Edit the active profile context used for tailoring and PDF rendering.</p>
                  <div className="field-grid">
                    {isJobMode && <>
                      <div>
                        <label htmlFor="newProfileName" className="label">CV profile</label>
                        <input
                          id="newProfileName"
                          type="text"
                          value={newProfileId || selectedProfileId || ""}
                          readOnly
                          aria-readonly="true"
                        />
                        <p className="helper cv-working-copy-note">
                          Working copy mode: nothing is saved until you confirm Tailor for a new profile version.
                        </p>
                        <button
                          type="button"
                          className="secondary cv-profile-id-button"
                          style={{ marginTop: 8 }}
                          onClick={() => openNewEntryDialog("assign-id")}
                        >
                          Choose profile ID
                        </button>
                      </div>
                      <div>
                        <label htmlFor="cvTemplateEntry" className="label">Template</label>
                        <select
                          id="cvTemplateEntry"
                          value={cvTemplateId}
                          onChange={(e) => onCvTemplateIdChange(e.target.value)}
                        >
                          <option value="awesomecv">AwesomeCV</option>
                          <option value="hipstercv">HipsterCV</option>
                        </select>
                      </div>
                    </>}
                    {!renderWorkspace && <div>
                      <label htmlFor="cvLanguageEntry" className="label">Output language</label>
                      <select
                        id="cvLanguageEntry"
                        value={cvOutputLanguage}
                        onChange={(e) => onCvOutputLanguageChange(e.target.value)}
                      >
                        {CV_OUTPUT_LANGUAGES.map((language) => (
                          <option key={language.value} value={language.value}>{language.label}</option>
                        ))}
                      </select>
                    </div>}
                  </div>

                  <div className="field-grid">
                    <div>
                      <label htmlFor="ctxCompany" className="label">Company</label>
                      <input
                        id="ctxCompany"
                        value={applicationContext.company || ""}
                        onChange={(e) => onApplicationContextChange((prev) => ({ ...prev, company: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label htmlFor="ctxDate" className="label">Application date</label>
                      <input
                        id="ctxDate"
                        type="date"
                        value={applicationContext.application_date || ""}
                        onChange={(e) => onApplicationContextChange((prev) => ({ ...prev, application_date: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label htmlFor="ctxJobTitle" className="label">Job title</label>
                      <input
                        id="ctxJobTitle"
                        value={applicationContext.job_title || ""}
                        onChange={(e) => onApplicationContextChange((prev) => ({ ...prev, job_title: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label htmlFor="ctxStatus" className="label">Application status</label>
                      <select
                        id="ctxStatus"
                        className="app-status-select"
                        value={applicationContext.application_status || ""}
                        onChange={(e) => onApplicationContextChange((prev) => ({ ...prev, application_status: e.target.value }))}
                      >
                        <option value="">Not set</option>
                        <option value="in-prep">In preparation</option>
                        <option value="applied">Applied</option>
                        <option value="invited">Invited</option>
                        <option value="interviewing">Interviewing</option>
                        <option value="offer">Offer</option>
                        <option value="rejected">Rejected</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>
                  </div>

                  <div className="field-grid">
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label htmlFor="ctxJobUrl" className="label">Job URL</label>
                      <input
                        id="ctxJobUrl"
                        value={applicationContext.job_url || ""}
                        placeholder="https://..."
                        onChange={(e) => onApplicationContextChange((prev) => ({ ...prev, job_url: e.target.value }))}
                      />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label htmlFor="ctxJobDescription" className="label">Job description</label>
                      <textarea
                        id="ctxJobDescription"
                        rows={5}
                        value={applicationContext.job_description || ""}
                        onChange={(e) => onApplicationContextChange((prev) => ({ ...prev, job_description: e.target.value }))}
                        placeholder="Optional: paste a job description to tailor CV remapping"
                      />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label htmlFor="loadedProfileCvText" className="label">CV text</label>
                      <textarea
                        id="loadedProfileCvText"
                        rows={8}
                        placeholder="Paste or edit CV text for this profile"
                        value={resumeText}
                        onChange={(e) => onResumeTextChange(e.target.value)}
                      />
                      <button
                        type="button"
                        className="ghost cv-example-toggle"
                        onClick={() => setShowExampleCvText((prev) => !prev)}
                      >
                        <Tag size={14} />
                        {showExampleCvText ? "Hide example CV text" : "Show example CV text"}
                      </button>
                      {showExampleCvText ? <pre className="example-box">{EXAMPLE_CV_TEXT}</pre> : null}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
            {(isJobMode || applicationContextOpen) && (
              <div className="cv-entry-cta-wrap">
                {isJobMode && tailorContext && !hideTailorAction ? (
                  <div className="w1-tailor-context">
                    <p className="w1-tailor-context-title">
                      Create an editable, job-tailored copy for {tailorContext.jobTitle || "this role"}
                      {tailorContext.company ? ` at ${tailorContext.company}` : ""}.
                    </p>
                    <div className="w1-tailor-context-grid">
                      <span><strong>Target job:</strong> {(tailorContext.jobTitle || "-")}{tailorContext.company ? ` · ${tailorContext.company}` : ""}</span>
                      <span><strong>Source profile:</strong> {tailorContext.sourceProfileId || "none selected"}</span>
                      <span><strong>Target profile:</strong> {tailorContext.targetProfileId || "auto-generated"}</span>
                      <span><strong>Template + language:</strong> {tailorContext.templateId || "awesomecv"} · {tailorContext.outputLanguage || "english"}</span>
                    </div>
                  </div>
                ) : null}
                <div className="cv-entry-actions">
                  {!hideUpdateAction ? (
                    <button
                      type="button"
                      className="secondary cv-action-save"
                      onClick={handleSaveProfileClick}
                      disabled={isUpdatingProfileCvText || isLoadingProfile}
                    >
                      <PencilLine size={14} />
                      {isUpdatingProfileCvText ? "Saving profile..." : "Save profile"}
                    </button>
                  ) : null}
                  {!hideTailorAction ? (
                    <button
                      type="button"
                      className="primary cv-action-remap llm-action-button"
                      title="Use AI to tailor this CV profile from your CV text and the job details you added above."
                      onClick={openRemapDialog}
                      disabled={typeof tailorActionDisabled === "boolean"
                        ? tailorActionDisabled
                        : (busy || saveState?.hasChanges || !resumeText.trim())}
                    >
                      <Sparkles size={14} />
                      {isRemappingProfileCvText ? "Tailoring profile..." : "Tailor CV with AI"}
                    </button>
                  ) : null}
                </div>
              </div>
            )}

            {!hideTailorProgress && isRemappingProfileCvText && remapProgress ? (
              <div className="refinement-progress">
                <div className="results-loading">
                  <Spinner size="sm" color="blue.500" />
                  <span>Tailoring your CV for this role. This can take about a minute.</span>
                </div>
                <div className="progress-header">
                  <span>CV tailoring progress</span>
                  <span>
                    {remapProgress.percent}% complete
                  </span>
                </div>
                <Progress.Root value={remapProgress.percent} size="sm" colorPalette="blue">
                  <Progress.Track>
                    <Progress.Range />
                  </Progress.Track>
                </Progress.Root>
                <p className="helper">
                  {remapProgress.elapsedSeconds}s / {remapProgress.timeoutSeconds}s elapsed
                </p>
              </div>
            ) : null}
          </>
        )}
      </div>

      {activeProfileId && renderWorkspace && <div hidden={profileBrowserOpen}>
        {renderWorkspace({
          initialEditorTab: tailorProfileId === activeProfileId ? "job-ai" : "content",
          onBack: () => setProfileBrowserOpen(true),
          onNew: () => onStartNewCv ? onStartNewCv() : openNewEntryDialog()
        })}
      </div>}
      {cvEntryError && <p className="error" role="alert">{cvEntryError}</p>}
      {importError ? <p className="error">{importError}</p> : null}

      {deleteDialogOpen ? (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="delete-profiles-title">
          <div className="modal-backdrop" onClick={() => setDeleteDialogOpen(false)} />
          <div className="modal-card">
            <div className="modal-header">
              <h2 id="delete-profiles-title">Delete selected profiles?</h2>
            </div>
            <p className="helper">
              You are about to delete {selectedPersistedProfileIds.length} profile(s). This action cannot be undone.
            </p>
            <div className="inline-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setDeleteDialogOpen(false)}
                disabled={isDeletingProfiles}
              >
                Cancel
              </button>
              <button
                type="button"
                className="secondary cv-action-danger"
                onClick={handleConfirmDeleteProfiles}
                disabled={isDeletingProfiles || !selectedPersistedProfileIds.length}
              >
                {isDeletingProfiles ? "Deleting..." : "Delete profiles"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {importDialogOpen ? (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="import-profiles-title">
          <div className="modal-backdrop" onClick={() => setImportDialogOpen(false)} />
          <div className="modal-card">
            <div className="modal-header">
              <h2 id="import-profiles-title">Import CV profiles</h2>
            </div>
            <p className="helper">
              Found {importPreview?.validCount || 0} valid profile(s) in file.
              {importPreview?.duplicateCount ? ` Ignored ${importPreview.duplicateCount} duplicate/invalid row(s).` : ""}
            </p>
            <div className="cv-import-summary">
              <span><strong>New:</strong> {importPreview?.newCount || 0}</span>
              <span><strong>Already existing:</strong> {importPreview?.existingCount || 0}</span>
            </div>
            <label className="cv-import-overwrite">
              <input
                type="checkbox"
                checked={overwriteOnImport}
                onChange={(event) => setOverwriteOnImport(event.target.checked)}
              />
              Overwrite existing profiles with the same profile ID
            </label>
            <div className="inline-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setImportDialogOpen(false)}
                disabled={isImportingProfiles}
              >
                Cancel
              </button>
              <button
                type="button"
                className="secondary cv-action-remap"
                onClick={handleConfirmImportProfiles}
                disabled={isImportingProfiles || !importPreview?.validCount}
              >
                {isImportingProfiles ? "Importing..." : "Import profiles"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {remapDialogOpen && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="remap-name-title">
          <div className="modal-backdrop" onClick={() => setRemapDialogOpen(false)} />
          <div className="modal-card">
            <div className="modal-header">
              <h2 id="remap-name-title">Choose a name for the new profile version</h2>
            </div>
            <p className="helper">A new tailored profile will be generated using your CV text and saved under this name.</p>
            <div>
              <label htmlFor="remapProfileName" className="label">New profile name</label>
              <input
                id="remapProfileName"
                type="text"
                value={remapProfileName}
                onChange={(e) => setRemapProfileName(e.target.value)}
              />
            </div>
            {remapTargetExists ? (
              <p className="error">This name already exists. Continuing will overwrite the existing profile and previous data cannot be recovered.</p>
            ) : null}
            <div className="inline-actions">
              <button type="button" className="secondary" onClick={() => setRemapDialogOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className={`secondary ${remapTargetExists ? "cv-action-danger" : "cv-action-remap"}`}
                onClick={handleConfirmRemap}
                disabled={!remapProfileName.trim()}
              >
                {remapTargetExists ? "Overwrite existing profile" : "Create new profile version"}
              </button>
            </div>
          </div>
        </div>
      )}

      <CvIdModal
        isOpen={newEntryDialogOpen}
        title={newEntryDialogMode === "assign-id" ? "Choose CV id" : "Create new CV"}
        helperText={newEntryDialogMode === "assign-id"
          ? "Choose the CV id for this working copy. Nothing is saved yet."
          : "Choose a CV id to create and save a new entry immediately."}
        inputLabel="CV id"
        inputId="newEntryProfileName"
        value={newEntryProfileName}
        onChange={(value) => {
          setNewEntryProfileName(value);
          if (newEntryError) setNewEntryError("");
        }}
        onCancel={() => setNewEntryDialogOpen(false)}
        onConfirm={handleConfirmCreateEntry}
        error={newEntryError}
        isBusy={isCreatingProfileEntry}
        confirmLabel={newEntryDialogMode === "assign-id"
          ? "Use this CV id"
          : (isCreatingProfileEntry ? "Creating..." : "Create and save")}
      />
    </div>
  );
}
