# Frontend Workflow Ownership Map

Date: 2026-06-14
Status: Current source-of-truth map for refactored frontend domains.

## Why this file exists
This map helps future agents quickly locate ownership after the W1/search/profile refactor work.

It reflects:
- Recent committed refactors (W1 state machine, workflow contract, search controller, search mappers).
- New utility split in profile domain (id, context, payload helpers).

## Shared action styles

- [styles.css](../frontend/src/styles.css) shares action metrics between Chakra and native controls using the [workspace theme](../frontend/src/theme.js). Use Chakra `Button` (blue solid, outline, ghost or red ghost) and `IconButton` with an accessible name. Native equivalents are `primary`, `secondary`, `ghost`, `btn-danger` and `icon-button`. Use `llm-action-button` for suggestions; primary generation actions stay blue.
- Use 14px semibold labels, 16px icons, an 8px gap and the shared radius. Default targets are at least 44px square. Reserve `btn-sm` for compact desktop toolbars (36px minimum on fine pointers). Keep navigation, tabs and selection cards distinct from actions.

## Shared forms and dialogs

- Use a wrapping `label.form-field` or an explicit label/control pair. The shared editor gives headline and email a full row. Section titles in [CvReview](../frontend/src/components/CvReview.jsx) remain local until Enter or Apply; Escape and Cancel discard the draft. Clearing and applying resets the default title.
- Mount [AppDialog](../frontend/src/components/AppDialog.jsx) only while open. It owns modal focus, the close button, Escape and backdrop dismissal. Mark a preferred field with `data-initial-focus`, use `modal-actions` with Cancel first, and disable actions while busy. Show errors inside the dialog. Fullscreen PDF and letter editors keep their own layouts.

## Composition root
- `frontend/src/App.jsx`
  - Role: composition and wiring across domains.
  - Should not become the primary home of domain transition rules or payload builder logic.

## W1 CV workflow domain
- `frontend/src/hooks/useW1CvWorkflowStateMachine.js`
  - Owns W1 transitions for integrated CV wizard flow.
  - Shares fresh-draft initialization between W1 Create and
    `handleStartStandaloneCv`; standalone starts without an existing document
    ID, source text, job context or review.
- `frontend/src/workflow/contracts/w1CvWorkflowContract.js`
  - Owns canonical states and invariant/transition helpers.
- `frontend/src/components/workflows/JobSearchCreateCvWorkflowView.jsx`
  - UI orchestration view consuming W1 domain outputs.

Canonical W1 states:
- `choice`, `create`, `branch`, `branch-review`

Required invariants:
- `branch-review` opens shared wizard at review step.
- Entering `branch-review` does not auto-run adaptation.
- Branch review CTA label is `Adapt CV to new job`.

## Search and rerank domain
- `frontend/src/hooks/useSearchWorkflowController.js`
  - Owns search input state, loading the backend-configured AI model, timeout, search lifecycle, rerank, and cache.
- `frontend/src/workflow/search/searchMappers.js`
  - Owns merge utilities and transient LinkedIn enrichment failure handling.

## Create-flow preview/autosave domain
- `frontend/src/hooks/useCreateCvWorkflowController.js`
  - Owns preview orchestration and autosave policy behavior.
  - Exposes save status, save errors, and explicit save/retry through the same autosave operation.
  - Saves every 20 seconds and on step leave; editing during an in-flight save remains pending.
  - `resetCvDraftState` clears the prior draft payload and save baselines when
    the workflow starts a fresh document.
  - Once a save baseline exists, compare subsequent drafts against that successful
    save, not only the editor's original canonical diff. Confirming the original
    wording again after a save is still an edit and must remain saveable.

## Shared review workspace and design system
- `frontend/src/workflow/profiles/groupCvProfiles.js` and `frontend/src/components/CvProfileList.jsx`
  - My CVs groups related documents once, parent before copies, with bounded
    indentation, per-document update dates and the guarded editor-open callback.
    The first sorted match ranks each group. Filtered-out relatives can be
    hidden and are excluded from bulk selection. Each branch independently
    toggles its children. Nested lists provide continuous connector lines and
    hover/keyboard ancestry highlighting via `profile-list.css`.
    Relations come only from saved `parent_profile_id` values and the complete
    accessible profile list, independent of search/status filters. Missing
    origins stop traversal; cycles cannot recurse or grow the layout.
    All lineage controls have at least 44 x 44 CSS px touch targets.
  - `backend/app/services/cv_storage.py` preserves the four saved provenance
    fields on updates/import overwrites. Creating a new identity still accepts
    explicit provenance from duplication, save-as and job-tailoring owners.
    Legacy profiles remain unrelated; names are never used to infer ancestry.
- `frontend/src/theme.js`
  - Chakra system with shared typography, button shape, and semantic `workspace.*` color tokens.
  - Use these tokens rather than introducing a second UI library or separate palettes.
- `frontend/src/components/CvReviewWorkspace.jsx`
  - Shared review shell for standalone Create CV, W1 create/branch-review and Manage profiles.
  - Owns the 56 px document header, CV switch and action menus, output language, save status, download actions, and narrow-screen Edit/PDF view switch.
  - Supplies a single local PDF toolbar through the preview render boundary: update/retry, freshness, zoom and fullscreen. The shared status row keeps edit state, last saved version, successful saves since a stale preview and download guidance visible in both mobile panes.
  - Receives available navigation callbacks from the flow owners; it does not implement profile loading or W1 transitions. The full document name stays available in both menus while the header truncates it.
  - Desktop exposes Save changes and the primary Download PDF directly; mobile exposes them and output language through the touch-accessible action menu.
  - The action menu opens the existing CV copies & advanced settings editor through controlled state, without duplicating its save/copy operations.
  - Keeps both panes mounted when switching mobile views so edits are not lost.
  - Owns the desktop split: Content/Design/Job & AI editor on the left (initially 45%),
    PDF on the right (55%), excluding the 12 px separator. Pointer capture and
    Arrow Left/Right (5 percentage points; Shift: 10), Home/End (25/75) resize
    the editor without tying behavior to an app view or the legacy layout hook.
  - Content starts selected. All three tab panels remain mounted and retain their
    independent scroll offsets. Arrow Left/Right and Home/End move tab focus
    without scrolling the document; switching tabs does not request a PDF.
  - Below 961 px, Edit CV/PDF preview switches replace the split; the bounded
    editor and PDF scrollers stay mounted across view changes and rotation.
  - The shared wizard also keeps review mounted while other steps are visible, preventing stale remounts during step-leave autosaves.
  - All five wizard steps share one visible navigation strip. The heading shows
    position and title. Narrow containers show numbered buttons with accessible
    names; the current step stays underlined. Steps 1-4 keep Next/example actions.
    The rail, library and document menus use Create CV for the same entry action.
    Step 5 supplies `wizardHeader` navigation,
    AI action and status through the existing review render boundary to the
    document header. Back and direct step buttons call the wizard's
    existing transitions (including step-leave autosave); the review editor stays
    mounted. Library/results navigation remains in the document action menu.
  - Generation shows a slim indeterminate status strip below the document toolbar,
    removed on completion. Failures use an alert beside the existing retryable AI
    action. Branch-review never starts generation on entry.
  - The workspace fills the remaining dynamic viewport from its measured document
    offset, with a flex-bounded body instead of a fixed 480 px minimum. Active review
    removes outer app/W1 card padding and redundant W1 headings. Desktop document
    and pane toolbars are 56 px each; preview status stays beside the update action.
    Mobile AI actions live in the document menu, keeping its header to one row.
  - My CVs library navigation hides (but does not unmount) the workspace and offers
    Back to editor. The library and full-height editor are never stacked.
- `frontend/src/components/review-workspace.css`
  - Scoped workspace layout and styling; the desktop editor scrolls independently of the PDF.
- `frontend/src/components/CvDesignControls.jsx`
  - Shared Design UI consumed by My CVs, standalone Create and W1 create/branch-review.
    Template, color and photo visibility live here, not in the workspace PDF card.
    Both current templates support color/photo; only HipsterCV supports header
    alignment and title/subtitle sizes. Workspace photo upload/removal and a visual
    on/off switch live in Design; the legacy non-workspace editor retains its upload.
    Changes use the existing save/render payloads and explicit Update preview.
    The non-workspace PDF card also reuses these controls rather than maintaining
    a second set of template settings.
    Design and the wizard's Template step reuse `TemplateCards` with named previews,
    a visible selection check and `aria-pressed`. Design offers named accent presets
    and a distinct dashed Custom picker in the same palette, with a textual hex
    value. Both Design cards reuse the library's `CvDesignThumbnail` recoloring
    with the active accent (sample layout, not CV content or PDF freshness).
    Reset uses the existing active-CV
    callbacks: template accent and photo visibility, plus HipsterCV header typography
    only when supported. It never removes a photo, changes content/job fields or
    switches templates. Typography is a native disclosure. Controls wrap and retain
    at least 44 px touch targets; switching Edit/PDF preserves their controlled state.
- `frontend/src/components/CvJobAiPanel.jsx`
  - Shared Job & AI editor in My CVs, standalone Create and W1 create/branch-review.
    Target-job fields are controlled by the active document's application context;
    choosing a saved job copies only its job fields and preserves the current
    application's history and output language. Closing the focused editor does
    not save or discard edits; the workspace's existing save policy applies.
    Without a target, offer only the two job entry paths. With a target, show
    the summary first; job fit and cover letters require a nonblank description,
    while tailoring uses the original CV text and configured model.
  - Target job and AI tailoring are separate from the independently collapsible
    original CV text and advanced settings. Native disclosure markers are replaced
    by Lucide icons/chevrons with Chakra buttons and workspace semantic colors.
  - Creating a tailored copy requires saved changes and a new, unused document
    name. It cannot overwrite the source. Branch-review delegates its exact
    `Adapt CV to new job` action to the shared wizard; opening or switching tabs
    never runs adaptation.
- `frontend/src/components/CvCoverLetter.jsx`
  - Job & AI opens the same modal editor in My CVs, standalone Create and W1
    create/branch-review. It uses the active editable CV fields (not the original
    resume), target job and current output language. Opening only loads a draft.
  - `POST /cover-letter` generates and checks the result against the CV in a
    second model call without the job description. The server checks the returned
    quotes literally; semantic support is model-assessed, not a factual guarantee.
    Cancellation ignores late results; it need not stop inference on the provider.
  - Authenticated `POST /cover-letter/draft` reads and `PUT /cover-letter/draft`
    saves plain text separately in `<profile-store-stem>.letters.sqlite3` beside
    the profile store. Include it in backups. One draft per user, saved CV ID and
    job URL (without URL: trimmed title, company and description). Changing language
    only affects the next generation. Deleting a CV removes its drafts; CV copies,
    exports, PDF rendering and autosave do not include letters.
  - Validation (#45): run `cd frontend && npm run test:run && npm run build`
    and `cd backend && ../.venv/bin/python -m pytest` from the repository root.
    In My CVs open a synthetic saved CV, Job & AI, Open cover letter. Generate,
    edit, save and reopen; compare profile JSON and rendered PDF canvas before/after.
    Switch jobs, save a different letter, return and verify the first. Decline
    regeneration, cancel a request and simulate HTTP 502: keep the prior text.
  - Shared browser: real generation and verification with local Gemma 4 (only
    `/models` default selection supplied once because the server returned 503).
    Standalone and W1 review checks mounted the real views with a prepared CV.
    At 360 x 800 and 390 x 844 CSS px, tap the editor, reduce height to 410 px
    to simulate keyboard space, enter multiple paragraphs, rotate and return,
    tap Save draft and Back, reopen. Text persisted, document width matched
    viewport width and controls were at least 44 x 44 px. Repeat on hardware
    with a native keyboard to verify OS-specific viewport behavior.
- `frontend/src/components/CvRequirementCheck.jsx` and
  `frontend/src/hooks/useCvRequirementCheck.js`
  - Shared, on-demand Job fit check in all three workspace paths. Uses the
    current edited canonical data, not the original CV text or saved revision.
    The flow views pass the active document's draft through explicit `cvData`.
  - Read-only `POST /cv/check-requirements` compares explicit job requirements
    with CV passages. The backend service validates every quotation against the
    exact submitted sources and returns Unicode-code-point offsets. Invalid or
    empty evidence is a retryable error, never a fabricated quotation.
  - Supported / Weak evidence / Not mentioned describe evidence, not ability.
    Input edits (including during a request) mark the captured result outdated;
    checking, switching tabs and retrying never adapt, save or render the CV.
  - Native disclosures expose job/CV quotations and source lines in single
    responsive blocks, with a touch-accessible Back to requirements action.
    Missing job description, CV content or model is named before a request.
  - Add experience / Improve wording opens `CvRequirementGuide` in Job & AI.
    Experience notes are mandatory without evidence or for a new entry.
    Placement suggests verified evidence or a new bullet for a named employer
    or uniquely matching role (at least two shared terms). Ambiguous matches
    require explicit selection. Only Generate suggestion requests wording.
    Review supports editing, regenerating, discarding and explicit confirmation.
    Discard/Back restore the original requirement. Skip is reversible.
  - `useCvRequirementCheck` tracks edited/skipped items until a successful
    recheck. Last-check evidence is never promoted by an edit. Only the exact
    next draft returned by the editor permits continuing to another requirement;
    unrelated edits including change-and-undo invalidate navigation/proposals.
    Confirmation shows the destination, text and current save/preview status.
    Undo change restores the immediately preceding draft only while the exact
    confirmed snapshot is current. It does not delete saved revisions.
  - `frontend/src/workflow/cvPassages.js` resolves verified Unicode-code-point
    evidence offsets to one complete editable canonical field, including multiline
    fields. Cross-field/ambiguous references require manual selection.
    New experience bullets and skill items append instead of replacing siblings.
  - `frontend/src/components/CvPassageContext.js` connects the shared workspace's
    Job & AI panel to its mounted Content editor. The editor validates the whole
    current draft snapshot and applies only the selected field, preserving entry
    IDs, sibling bullets and job context. It uses regular save/preview boundaries.
- `frontend/src/components/PdfPreview.jsx`
  - While a Job fit confirmation is visible, `workflow/pdfPassage.js` locates
    a unique matching passage in the current PDF.js text runs. Preview-only
    overlays mark the matching runs, never the exported document. Stale or
    updating previews suppress highlights; ambiguous matches are not marked.
  - Renders all pages with local PDF.js assets instead of relying on a browser PDF plugin. Each preview URL owns a separate render task, destroyed on replacement.
  - Zoom is relative to the available page width (100% fits). Resizing or zooming redraws the loaded PDF at display density without a new backend request.
  - Workspace zoom is controlled by the shared workspace and survives preview updates; other consumers retain local zoom controls.
  - Owns fullscreen in a viewport-sized modal dialog, with the same mounted PDF.js document/canvases and no backend render request on opening. No native Fullscreen API is required on mobile.
  - Owns current-page indication, previous/next navigation, fullscreen zoom/fit and stale-preview status. Close and Escape restore inline zoom, PDF scroll and opener focus without unmounting the editor. If rotation hides the original opener, focus returns to the selected mobile view control.
  - `frontend/src/components/pdf-preview.css` keeps all PDF actions at least 44 x 44 CSS px and the dialog visible across mobile pane hiding and orientation changes.
- `frontend/src/hooks/usePdfPreviewRender.js`
  - Owns preview request exclusion and successful-render acknowledgement. Keeps the previous PDF while updating or on failure, ignores superseded responses, and subtracts only the successful saves captured when the render started.
- `frontend/src/components/CvReview.jsx`
  - [CvEntryList](../frontend/src/components/CvEntryList.jsx) shows one expanded entry per section for experience, education, volunteering, awards, certificates and publications. Edits update the canonical draft immediately; Done collapses the entry without saving or discarding it. Reordering uses the arrow buttons or desktop drag handles. [cvEntrySections](../frontend/src/workflow/cvEntrySections.js) keeps entry identity and full text in the draft, not the length-limited template mapping.
  - Workspace Content uses one compact accordion across My CVs, standalone Create
    and W1 create/branch-review. A sticky toolbar combines Jump to section,
    Add section, Organize sections and Collapse all. Jump opens the selected
    section and focuses its first field, entry toggle, Add button or heading. Collapse all and section
    headings use native keyboard-operable buttons.
  - Closed headings show a content summary or entry count and indicate invalid
    fields. Section bodies stay mounted; collapsing does not change content,
    section order or PDF visibility. Header visibility and the section actions
    menu (Rename) work without toggling expansion. Hidden sections remain
    labelled and can be restored from the header or Add section.
  - Optional personal/contact fields live in Additional details, a native
    disclosure independent of their existing PDF visibility controls.
  - Supplies supported sections, labels and template-column orders to
    `CvSectionControls`. Add section restores a hidden section once, retains its
    content and opens its editor. Unsupported keys and duplicate saved section
    keys are filtered during normalization.
  - Omits the duplicate Content heading and photo upload above personal fields;
    sections and their entries use separators, with advanced/rewrite cards kept secondary.
  - Discards outdated mapping responses so late previews cannot overwrite newer edits.
  - Read-only review retains its advanced layout.
- `frontend/src/components/CvSectionControls.jsx`
  - Shared Add section / Organize sections controls in My CVs, standalone Create
    and W1 create/branch-review. Uses the existing controlled orders and draft,
    save and preview boundaries; it never saves or renders a PDF itself.
  - Personal information remains fixed before the sections. HipsterCV keeps
    Contact first in the sidebar and permits movement only within each template
    column. The UI explains these constraints; unsupported cross-column drops
    leave both orders unchanged.
  - Native mouse drag and named Move up/down buttons use the same reorder
    operation. Focus follows the moved list entry, including at the first/last
    position, and a polite live region announces its new position and column.
    Touch disables dragging on the handle; scrolling alone cannot reorder.
    Buttons have at least 44 x 44 CSS px touch targets.
- `frontend/src/components/CvSectionSuggestion.jsx` and
  `frontend/src/hooks/useCvSectionSuggestion.js`
  - Shared on-demand wording review beside text-bearing Content fields in all
    workspace paths. Keeps original, proposal and reason separate; only confirmed
    text calls the existing field-update boundary.
  - Invalidates reviews after passage edits and ignores late responses after
    CV switches, cancellation or unmount. Never owns saving or PDF rendering.
  - The read-only `/cv/suggest-section` backend conservatively rejects novel
    content vocabulary/numbers. See [section suggestions](cv-section-suggestions.md)
    for the safety boundary and mobile validation procedure.

Save status and PDF freshness are separate: an unsaved edit can already be visible in a
manually refreshed preview, and a saved CV can still have an outdated PDF. Preview
freshness compares the current render request with the successfully rendered request.
Both editor download actions use the exact rendered blob and filename, never a new
render. Missing, stale, updating or failed previews block download. Pending mappings
withdraw the old render input until the current mapping is ready. Saving a matching
preview does not show a warning. The count is shown as text only for stale previews
and advances on successful saves, not edits or failures. Both guided and managed
editors compare against the normalized saved CV so opening it is not an edit.
AI generation/adaptation remains an explicit action.

The **My CVs** rail entry opens the library. `CvProfileList.jsx` owns responsive browsing, search,
status filtering, sorting and ID-bound row actions for management, and selection
for W1 branching. In My CVs, the tree and Starting CV label identify origins
without a permanent blue row background. Only the document tree scrolls;
in short panes the controls scroll with it instead of competing for space.
`CvDesignThumbnail.jsx` displays lazy, local template samples
recolored with each document's saved theme color. These are explicitly labeled
design previews, not PDF content or PDF freshness indicators. Unknown templates
and image/display failures keep a neutral, fixed-size placeholder without
disabling opening. No profile/PDF fetch, rendering endpoint, AI call, document
cache or shared-user content is introduced by thumbnails. The existing protected
profile list remains the source of document identity and design data.
`profilePayloadUtils.js` shares color normalization and template defaults between
the editor and thumbnails. `useCvProfilesController.js` owns persisted-document duplication
and PDF download (fresh deterministic mapping plus the shared template-design
payload helper). `CvEntry.jsx` owns the
bulk actions and optional job details and tailoring. A listed or preselected ID alone
does not open the workspace. `CreateCvView.jsx` reuses the guided review workspace
after a CV loads; switching keeps the editor mounted until the change is confirmed.
Managed CVs render once on opening, then use explicit preview updates and manual
saves. The 20-second and step-leave autosaves remain specific to guided creation.
When a managed CV is open, `CvEntry` supplies the workspace through its
`renderWorkspace` boundary instead of showing a separate My CVs header card.
Its existing New CV dialog and library/browser remain available through the
document header; job context and tailoring live in the left Job & AI tab.
Profile switches still use the
existing save/discard confirmation. W1 navigation uses the state-machine actions;
switch/new actions remain disabled while changes need saving.

### Compact section editing validation (issue #38)

- Focused regression:
  `cd frontend && npm run test:run -- src/components/CvReviewWorkspace.test.jsx src/components/cvNewbie/CvDraftWizard.test.js src/hooks/useW1CvWorkflowStateMachine.test.jsx src/workflow/contracts/w1CvWorkflowContract.test.js`.
  Covers the public shared editor markup, initial collapsed sections/counts,
  mounted optional values and existing shared wizard/W1 contracts.
- Build: `cd frontend && npm run build`. This JavaScript frontend has no separate
  typechecking command.
- Browser checks use the shared Job Agent page at `http://localhost:5173/`.
  In My CVs, open a sample CV, select Experience, verify it opens and focuses an
  input. Toggle its heading with Space and Enter; compare the field values before
  and after. Activate Collapse all with Enter and check every heading is closed.
- Enter an invalid email, close Personal information and verify Check fields.
  Reopen and restore the valid email. Open/close Additional details and verify
  contact values and explicit PDF visibility controls remain unchanged.
- Repeat at **360 x 800** and **390 x 844 CSS px**: jump to the last section,
  then back to Personal information. Measure the focused input and sticky jump
  selector within the viewport, visible section buttons/disclosures at least
  **44 x 44 CSS px**, and document scroll width no greater than viewport width.
  These checks passed; a min-content grid overflow in the managed workspace was
  fixed. A **390 x 500** reduced viewport also passed to simulate keyboard space.

  A real on-device software keyboard is not provided by desktop Playwright;
  repeat the last-section/return check on a phone with its keyboard open.
- Standalone Create: generate a sample CV, save with a unique test ID, edit a
  field and observe successful interval/step-leave saves without automatic PDF
  requests. Restore test values afterwards. The preview badge must increment
  only after successful persistence, not on disclosure changes or failed saves.
  Actual consecutive saves were **20,007 ms** apart; step-leave persistence and
  manual preview passed. A one-shot HTTP 503 save fixture left the badge unchanged;
  retry and restoring the sample field both persisted successfully.
- W1: the local backend reports scraping disabled. Only health/search responses
  were temporarily replaced in the browser with a synthetic Example Labs job;
  CV generation, mapping and persistence used the real backend. Branch from the
  sample CV: review opened at step 5 with **Adapt CV to new job**, persisted
  content matched the source, and switching Content/Job & AI did not request
  parsing or rewriting. W1 Create generated a fresh sample through the wizard.
  Both W1 paths passed the same jump/focus, keyboard and three viewport checks.
  My CVs and standalone Create also passed those viewport checks.
- Explicit PDF render requests before/after closing Additional details and
  Collapse all had identical payloads. Browser fixtures and all three temporary
  test profiles were removed afterwards.
- Final frontend validation: **41 tests in 7 files passed** and the production
  build passed (existing Vite deprecation/chunk-size warnings only).

### Adding and organizing sections validation (issue #39)

- Focused regression:
  `cd frontend && npm run test:run -- src/components/CvReviewWorkspace.test.jsx src/components/cvNewbie/CvDraftWizard.test.js src/hooks/useW1CvWorkflowStateMachine.test.jsx src/workflow/contracts/w1CvWorkflowContract.test.js`.
  Covers both template columns, saved order/content, duplicate/unsupported keys,
  fixed headings, disabled boundary actions and supported missing sections.
- Build: `cd frontend && npm run build`. There is no separate JavaScript
  typechecking command. Full frontend suite: `npm run test:run` (**43 passed**).
  Full backend suite: `cd backend && ../.venv/bin/python -m pytest -q`
  (**64 passed**); the global `pytest` shim has no active installation.
- Shared-browser checks at `http://localhost:5173/`:
  1. In My CVs, hide Interests, open Add section and restore it. Add an entry,
     hide/restore again and verify its content survives without duplicate
     sections. In Organize sections, move Summary with Enter/Space and native
     mouse drag; verify list-entry focus and the announced position.
  2. Save, reload and reopen the CV. Update the PDF explicitly and check actual
     PDF text with PDF.js, not just the submitted payload. AwesomeCV preserved
     Skills before Summary; HipsterCV preserved Interests before Summary in its
     sidebar and Education before Skills in its main column. Entry content also
     survived. A cross-column HipsterCV drop changed neither column.
  3. Repeat at **360 x 800** and **390 x 844 CSS px**. Scroll the Content panel
     after touch pointer-down on a handle: its draggable property is false and
     section order stays unchanged. Activate Move down/up via touch-compatible
     buttons; focus follows the entry. Measured minimum targets were **44 x 44**
     and document scroll widths were exactly **360** and **390** respectively.
     Screenshots were inspected; controls use workspace tokens and compact
     rounded rectangles rather than the legacy pill-button styling.
  4. Repeat adding/reordering in standalone Create and W1 Create. In Create,
     edits made no automatic PDF requests; a 21-second observation included
     the 20-second autosave. A deliberately failed save exposed an alert/retry
     and kept the preview badge unchanged; retry incremented it by one.
     Leaving review for step 4 also issued a successful save.
  5. Enter W1 Branch-Review from a saved source: step 5 opens immediately with
     **Adapt CV to new job**, and entry/reordering makes no parse/adapt request.
     Saving and explicit PDF update both succeeded.
- W1 browser setup temporarily overrode the disabled scraping health flag and
  supplied a schema-shaped synthetic search result. CV parsing, mapping, saving
  and PDF rendering used the real local backend. Test routes/cache were removed,
  the sample CV was restored and the two newly created test CVs were deleted.

### My CVs > Applications (issue #46)

`CvEntry.jsx` keeps `Applications.jsx` mounted behind the managed editor, so
Back restores filters and list position. `workflow/profiles/applications.js`
projects saved profiles, not drafts or a second application store. Profiles
without job or application details are excluded. Exact trimmed job URLs group
CVs; without a URL only explicit duplicate links with matching company, title
and description group them. Names alone never link records. The most recently
updated profile supplies the whole row, including cleared fields. This is a
profile timestamp, not a separate application revision. In Applications (#74,
#76), expand the CV count to open a specific version. Edit the status directly
for a single CV or choose Edit status beside one version. The profile workflow
controller saves only that profile, preserving its date and content with the
existing revision-checked PUT. The saved version becomes the row source, so
filters and counts can change. Save pending edits to that CV first. A conflict
requires reloading and reviewing the current value before trying again.

Validation: `cd frontend && npm run test:run && npm run build` passed (81 tests).
Shared-browser Playwright used a same-origin frame running the live app and API
to preserve unsaved work in the original tab. Desktop 1285 x 743 and mobile
360 x 800 / 390 x 844 CSS px:

1. Save 11 synthetic CVs with 10 distinct job URLs. Filter Applied and Dec 11-20
   2026 inclusive; verify 10 rows and two links on the shared job.
2. Open a single-CV job, change Applied to Offer under Application details and
   Save changes. Check GET returns Offer, Applied now counts nine, Offer one.
3. On each mobile size tap Reset and the native controls (values supplied with
   Playwright selectOption/fill, not OS picker automation). Scroll down, touch
   a CV and touch My CVs in the editor. Verify the same filters and list offset
   (852 / 828 px respectively), no horizontal page overflow and targets at
   least 44 x 44 px, including the 46 x 44 back button.
4. Remove the frame, restore emulation and delete only test records. Confirm
   none remain. Empty/error/no-match cases are covered by the component test.

### My CVs document-list validation (issue #35)

- Focused regression:
  `cd frontend && npm run test:run -- src/components/CvProfileList.test.jsx src/hooks/useCvProfilesController.test.jsx src/hooks/useW1CvWorkflowStateMachine.test.jsx src/components/CvReviewWorkspace.test.jsx`.
  Covers document ordering/metadata, row action IDs, retryable load failures
  versus empty/loading states, non-overwriting copies and failed-copy reporting.
- Full frontend regression: `cd frontend && npm run test:run`.
- Production build: `cd frontend && npm run build`; there is no separate
  typechecking script in this JSX project.
- Shared-browser Playwright checks used synthetic CV/API data, with writes
  intercepted in browser memory, and a minimal valid PDF. Existing saved CVs
  were not modified. The search-result cache was backed up and restored.
- At **360 x 800** and **390 x 844 CSS pixels**, search for a CV/company,
  select Base CV or applied, change sort order and open that row's menu.
  The menu summary measures **44 x 44 px**; menu buttons measure
  **126 x 47.5 px** and **141 x 47.5 px**, respectively. Document widths
  remain **360** and **390 px**. Screenshots were inspected for the mobile
  two-column inline menu and compact document block.
- Search by company, sort by name and filter applied, scroll the list to
  **200 px**, open a document and return: search, status, sort and the
  **200 px** position are unchanged.
- Duplicate a filtered document, edit/save its copy and compare source content:
  source first name remains Alex, copy changes independently. PDF action reads
  the selected copy's ID, maps deterministically, retains its template, color
  and photo setting, and creates the PDF blob download link.
- Tailor to job opens the selected document's Job & AI tab without running AI.
  Unsaved edits disable New CV and Duplicate; switching opens the existing
  save/discard dialog. Cancel preserves edits, explicit discard switches, and
  a cancelable browser-leave event is prevented.
- Load error exposes Retry loading CVs; retry restores rows. No matches offers
  clearing search/filters; an empty library instead invites creation/import.
- New CV starts standalone at step 1 and reaches CV text at step 3. W1 Create
  uses the same steps; W1 Branch-Review starts at step 5, exposes exactly
  `Adapt CV to new job`, and makes zero parse requests on entry.
- The Standards review caught retained-document state on New CV. Reproduction:
  open an existing HipsterCV document, start New CV, select AwesomeCV and leave
  step 1; before the fix this wrote to the existing document. After shared
  fresh-session initialization, CV text is empty, no old review remains, the
  source keeps HipsterCV, and there are **zero writes after step leave and
  21 seconds** (beyond the autosave interval). The focused workflow test covers
  clearing source identity, text, job context and review.
- Final validation: **38 tests across 7 files pass**, production build passes.
  Only the Standards review ran; the second/Spec axis was replaced by the
  documented Playwright checks as requested.
- Browser bridge native-click/download-event waits timed out; action checks
  used Playwright locators with DOM-dispatched clicks and inspected the
  generated download anchor. Touch-target geometry was measured, not a physical
  touchscreen gesture or an OS-level downloaded file.

### Compact wizard review validation (issue #33)

- Focused regression:
  `cd frontend && npm run test:run -- src/components/CvReviewWorkspace.test.jsx src/components/cvNewbie/CvDraftWizard.test.js`.
  Covers document-header navigation instead of five step cards, generation
  status/removal and retryable errors, mounted review content, model availability
  and W1 branch-review's explicit action.
- Full frontend regression: `cd frontend && npm run test:run`.
- Production build: `cd frontend && npm run build`; no separate typecheck script
  exists for this JSX project.
- Shared-browser Playwright checks use synthetic API responses, including the
  mapping endpoint's `{ payload: ... }` response and a minimal valid PDF. No saved
  user profiles are written.
- At **360 x 800** and **390 x 844 CSS pixels**, both standalone review and W1
  branch-review: open the step disclosure by touch, select CV text, return to
  review, touch Back and return with Next. Source text and editor edits remain.
  Open CV actions and verify Download PDF is reachable despite the long document
  name. Back, summary and menu entries measure at least 44 x 44 pixels; the AI
  action measures 44 pixels high. Neither the open step menu nor the page exceeds
  the viewport width. The step popover is anchored to the navigation group,
  avoiding overflow from the summary's inline offset.
- Screenshots inspected for the open mobile menu, long-name review, W1 generation
  status and desktop W1 create/editor. The progress track measures 3 pixels high;
  it disappears after success and failure. A failed adaptation exposes an alert
  and the exact `Adapt CV to new job` retry action; retry succeeds.
- My CVs opens the existing document workspace without a wizard stepper. W1
  Create follows the same wizard and reaches the editor after generation/save.
  W1 Branch-Review opens directly in step 5 with zero parse calls on entry.
- Autosave checks: step-leave failure leaves the badge unchanged (3 -> 3);
  successful step leave increments it (3 -> 4); a subsequent edit is saved by
  the 20-second interval (4 -> 5). No automatic PDF request accompanies edits.
  With a valid mapping, explicit Update preview renders the PDF and enables
  Download PDF; generation retains its existing one-time preview behavior.

### Document-header validation (issue #29)

- Focused regression: `cd frontend && npm run test:run -- src/components/CvReviewWorkspace.test.jsx`.
- Full frontend regression: `cd frontend && npm run test:run`.
- Production build: `cd frontend && npm run build` (this JSX project has no separate typecheck script).
- Playwright in the shared Job Agent browser: My CVs, standalone Create CV,
  W1 Create and W1 Branch-Review exercised with synthetic profile/search/parse
  responses. Profile writes were intercepted rather than changing saved user CVs.
  PDF rendering/download used the real local endpoint: HTTP 200,
  `application/pdf`, and a clicked blob download link named `cv.pdf`.
- Mobile steps at **360 x 800** and **390 x 844** CSS pixels: open a long-name CV,
  open both menus by click (no hover), confirm the full name, check Save changes,
  Switch CV and Download PDF targets, and open the advanced settings.
  Verified 56 px header, truncation, targets at least 44 x 44 px and no horizontal
  page overflow. Both guided paths also passed the mobile overflow/header checks.
- Save checks: pending/saving/saved/error remain distinct; simulated HTTP 503
  exposes Retry save and retains edits. Successful saves increment the preview
  badge; failures do not. A saved CV can still show an outdated PDF.
  Guided edits save on step leave and on the existing 20-second cadence without
  automatically refreshing the PDF after edits.
- W1 Branch-Review opens step 5 without a parse/adaptation request and retains
  the exact explicit CTA `Adapt CV to new job`. New CV returns W1 to step 1.

### Local PDF-toolbar validation (issue #30)

- Focused regression: `cd frontend && npm run test:run -- src/components/CvReviewWorkspace.test.jsx`.
  Covers the shared local toolbar, failure/retry, save count, and zoom controls.
- Full frontend regression: `cd frontend && npm run test:run`.
- Production build: `cd frontend && npm run build`; no separate typecheck
  script exists in this JSX project.
- Shared-browser Playwright checks used synthetic CVs and intercepted profile
  writes, with actual local PDF rendering and PDF.js canvases. No existing CV
  was edited. My CVs, standalone Create, W1 Create and W1 Branch-Review all
  expose the same local toolbar.
- Failure sequence: failed save leaves the successful-save badge unchanged;
  two successful saves increment it; failed rendering keeps the previous PDF
  and count and exposes Retry preview; successful retry clears the included
  saves. A delayed render plus another edit/save leaves one save and an
  out-of-date status after completion. A double click produced one request;
  the next explicit update acknowledged the remaining save.
- Guided creation: checked a failed 20-second autosave, successful step-leave
  and interval saves, and manual preview updates. W1 Branch-Review opened at
  step 5 with no parse/adaptation request and the exact
  `Adapt CV to new job` CTA; W1 Create reused the draft-generation wizard.
- Mobile reproduction at **360 x 800** and **390 x 844** CSS pixels:
  select PDF preview, open Zoom options by touch/click, zoom to 150% or 175%,
  then Fit to width. Update and freshness remain visible; secondary controls
  move into the menu based on the preview pane's width (below 480 px).
  Check visible toolbar/menu targets are at least 44 x 44 px and
  `document.documentElement.scrollWidth <= innerWidth`. At increased zoom,
  the PDF region's scroll width exceeds its client width without page
  overflow. The same checks passed for My CVs and both W1 paths.

### Split-workspace validation (issue #31)

- Focused regression: `cd frontend && npm run test:run -- src/components/CvReviewWorkspace.test.jsx`.
  Covers Content-first tabs, editor-before-PDF order, accessible initial separator
  value, Design controls outside the PDF, and template-dependent settings.
- Full frontend regression: `cd frontend && npm run test:run`.
- Production build: `cd frontend && npm run build`; this JSX project has no
  separate typecheck command.
- Shared-browser Playwright used synthetic profiles/search/parse responses and
  intercepted profile writes. Save-error tests used an isolated browser fetch
  interceptor, restored afterwards. No existing user CV was edited.
- Desktop measured a 1302 px body: 580.5 px editor, 12 px separator, 709.5 px PDF
  (45:55 of usable width). Arrow Right changed 45 to 50%; pointer drag resized
  the split. Content and PDF scroll positions survived Content/Design switches,
  as did inputs and 125% zoom, with no additional render on tab switching.
- HipsterCV alignment changed in Design; an explicit Update preview sent
  `template_id: hipstercv` and `header_text_align: center` to the real local
  render endpoint (HTTP 200, `application/pdf`), displayed by PDF.js.
- My CVs, standalone Create, W1 Create and W1 Branch-Review exercised the shared
  tabs and mobile editor/PDF switches at **360 x 800** and **390 x 844** CSS px.
  Branch-Review opened step 5 with zero parse/adaptation calls and the exact
  `Adapt CV to new job` CTA. New CV returned W1 to step 1.
- Mobile reproduction: edit First name, scroll Content, select Design, switch
  to PDF and back; rotate to landscape and back, then verify the selected tab,
  field value and Content/PDF offsets. Increase PDF zoom before switching views
  and verify it remains selected. Visible workspace buttons/selects/menu
  summaries measured at least 44 x 44 px; document scroll widths were 345/375 px
  at 360/390 px viewports (no horizontal page overflow).
- Guided Create remained manual after edits and step-leave saves. A real
  20-second autosave with an injected HTTP 503 retained edits and the prior badge
  count (4); successful Retry save advanced it to 5 without rendering a PDF.

### Active-document Job & AI validation (issue #32)

- Focused regression: `cd frontend && npm run test:run -- src/components/CvReviewWorkspace.test.jsx src/components/cvNewbie/CvDraftWizard.test.js src/workflow/contracts/w1CvWorkflowContract.test.js`.
  Covers the shared Job & AI tab, protected copy action with unsaved changes,
  no-target entry actions and the exact W1 branch-review action.
- Full frontend regression: `cd frontend && npm run test:run` (29 tests passed).
  Production build: `cd frontend && npm run build`; no separate typecheck
  script exists in this JSX project.
- Playwright ran in a fresh shared integrated-browser tab after the previous tab
  stopped responding. Both real template PNGs loaded (natural widths 1292/1298).
  Synthetic auth, profiles, search, AI and profile writes were intercepted in the
  test page, without modifying existing CVs. PDF failure/retry used synthetic
  responses and a valid synthetic PDF, not a real backend/LLM rendering test.
- My CVs: edit job title/company/URL/description, save, switch between two CVs
  and back, verify isolated context and persisted French/German document
  languages. An unsaved edit disables copying; an existing name cannot be
  overwritten. Explicit copying sent the saved context and document language,
  produced a new lineage child, and left the original fixture byte-for-byte
  unchanged. Unsaved profile switching retains the existing save/discard dialog.
- Standalone Create: no target offers Add job description and Select a saved
  job. Choosing a saved job preserves output language. Step leave saves the
  edited description without adaptation or PDF rendering. Two failed interval
  save attempts were exactly 20,000 ms apart, retained edits and the prior badge;
  successful retry incremented the badge. Tab switches and edits did not render
  a PDF; explicit retry rendered once and acknowledged included successful saves.
- W1 Create: inherits the job-detail target, generates only on explicit action
  and saves edited context on step leave. W1 Branch-Review opens step 5 with no
  parse or render request. Its initial working copy gets a new unused ID and
  source lineage and is persisted before the editor opens, so an unchanged
  branch is not lost and saves cannot modify the original. Clicking the exact
  `Adapt CV to new job` action sends one parse with the current edited context.
  An injected failure while creating the working copy kept the editor closed
  and exposed the save error; retry persisted a lineage child before step 5
  opened, with no parse/render and an unchanged source fixture.
- Mobile reproduction at **360 x 800** and **390 x 844** CSS px for all four
  paths: select Job & AI, expand Job description, enter a long description,
  click Done editing to leave the textarea, switch to PDF preview and back,
  reopen and verify the draft. Check collapsed/open controls, then scroll to the
  tailoring action. Visible Job & AI targets measured at least 44 x 44 px,
  native summary markers were `none`, and no horizontal document overflow
  occurred. These are viewport-based browser checks, not a physical-device
  software-keyboard test.

### Fullscreen PDF validation (issue #40)

- Focused regression:
  `cd frontend && npm run test:run -- src/components/PdfPreview.test.jsx src/components/CvReviewWorkspace.test.jsx`.
  Covers opening the existing document from the shared toolbar without reloading,
  inline zoom/scroll/focus restoration, page boundaries, Close/Escape and missing PDF.
- Final commands: `cd frontend && npm run test:run` and
  `cd frontend && npm run build`. This JSX project has no separate typecheck script.
- Live shared-browser checks used the existing synthetic Alex Rivers CV in My CVs
  and the standalone review. One-page PDF, zoom, fit, Close and Escape passed.
  An unsaved first-name edit survived fullscreen and was restored without saving.
  Content scroll (120 px), PDF scroll (80 px) and inline 100% zoom survived closing;
  fullscreen opening/editing did not add a `/cv/render-template` request.
- An isolated temporary browser fixture mounted the real Create/W1 views, shared
  wizard and autosave controller with a valid synthetic two-page PDF. Both page
  buttons, page indication, 125% zoom and fit passed. W1 Create and standalone
  review retained edits; W1 step leave saved them. Branch-review opened step 5
  with the exact `Adapt CV to new job` CTA and zero parse/adaptation requests.
- Autosave retained its production 20-second configuration. With Playwright's
  controlled clock, the fixture had zero saves at 19,999 ms and one at 20,000 ms.
  An intercepted HTTP 503 exposed Retry save and left the badge at one; the next
  successful interval save advanced it to two. Preview updates stayed at zero
  until the explicit Update preview action.
- Fixture boundaries: generation, authentication and profile persistence were
  not live end-to-end checks. Profile writes were intercepted for the exact
  fixture ID; its mapping requests reported HTTP 401. The live app reported an
  unavailable LLM (HTTP 502). PDF.js rendering and the UI/controller behavior
  under test remained real. No existing record was saved or deleted.
- Mobile reproduction, repeated after integrating the button into the toolbar:
  select PDF preview, open fullscreen, zoom/fit, navigate pages, rotate and close.
  At **360 x 800**, **390 x 844**, **800 x 360** and **844 x 390 CSS px**, the
  dialog exactly filled the viewport and document scroll width equalled viewport
  width. Every fullscreen button measured at least **44 x 44 CSS px**. Zoomed
  content scrolled inside the PDF region, not the document. Real touch events
  closed the dialog without a keyboard; screenshots were visually inspected.
- Desktop-to-mobile rotation while Edit CV was selected kept fullscreen visible.
  Closing restored Edit CV and focused its selected view button when the original
  opener became hidden. The fullscreen action remained inside the existing
  local toolbar at desktop and mobile widths; it added no standalone row.
- The fixture was unmounted, its object URL revoked, routes removed and its tab
  closed before deleting its temporary source. The original shared app remains
  usable with the saved synthetic CV unchanged.

## Profile domain
- `frontend/src/hooks/useCvProfilesController.js`
  - Owns profile list refresh and bulk operations (delete/import/export).

- `frontend/src/workflow/profiles/profileIdUtils.js`
  - Owns profile id normalization, suggestion, versioning, company suffix, and draft id generation.

- `frontend/src/workflow/profiles/profileContextUtils.js`
  - Owns profile context mapping/snapshot and context diff/match helpers.

- `frontend/src/workflow/profiles/profilePayloadUtils.js`
  - Owns payload and lineage builders for create/update/remap/draft/save flows.

## Where to debug by symptom
- W1 step or transition bug:
  - `useW1CvWorkflowStateMachine.js`
  - `w1CvWorkflowContract.js`

- Search/rerank/cache behavior issue:
  - `useSearchWorkflowController.js`
  - `searchMappers.js`

- Profile naming/versioning issue:
  - `profileIdUtils.js`

- Profile context mismatch/diff issue:
  - `profileContextUtils.js`

- Profile save/remap payload shape issue:
  - `profilePayloadUtils.js`

## Guardrails for future refactors
- Keep transition rules in domain modules/hooks, not scattered in view components.
- Keep payload-assembly logic in profile workflow utilities.
- Keep cross-flow parity between standalone Create CV and W1 create/branch-review flows.
- If ownership moves again, update this file and instruction files in the same change set.
