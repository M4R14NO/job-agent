# Frontend Workflow Ownership Map

Date: 2026-06-14
Status: Current source-of-truth map for refactored frontend domains.

## Why this file exists
This map helps future agents quickly locate ownership after the W1/search/profile refactor work.

It reflects:
- Recent committed refactors (W1 state machine, workflow contract, search controller, search mappers).
- New utility split in profile domain (id, context, payload helpers).

## Composition root
- `frontend/src/App.jsx`
  - Role: composition and wiring across domains.
  - Should not become the primary home of domain transition rules or payload builder logic.

## W1 CV workflow domain
- `frontend/src/hooks/useW1CvWorkflowStateMachine.js`
  - Owns W1 transitions for integrated CV wizard flow.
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

## Shared review workspace and design system
- `frontend/src/theme.js`
  - Chakra system with shared typography, button shape, and semantic `workspace.*` color tokens.
  - Use these tokens rather than introducing a second UI library or separate palettes.
- `frontend/src/components/CvReviewWorkspace.jsx`
  - Shared review shell for standalone Create CV, W1 create/branch-review and Manage profiles.
  - Owns the document header, save/preview status, explicit preview and download actions, and narrow-screen Edit/PDF view switch.
  - Keeps both panes mounted when switching mobile views so edits are not lost.
  - The shared wizard also keeps review mounted while other steps are visible, preventing stale remounts during step-leave autosaves.
  - The wizard keeps the selected step visible when its horizontal stepper resizes.
- `frontend/src/components/review-workspace.css`
  - Scoped workspace layout and styling; the desktop editor scrolls independently of the PDF.
- `frontend/src/components/PdfPreview.jsx`
  - Renders all pages with local PDF.js assets instead of relying on a browser PDF plugin. Each preview URL owns a separate render task, destroyed on replacement.
  - Zoom is relative to the available page width (100% fits). Resizing or zooming redraws the loaded PDF at display density without a new backend request.
- `frontend/src/components/CvReview.jsx`
  - In workspace mode, supports focused section editing and an all-sections view for ordering.
  - Discards outdated mapping responses so late previews cannot overwrite newer edits.
  - Read-only review retains its advanced layout.

Save status and PDF freshness are separate: an unsaved edit can already be visible in a
manually refreshed preview, and a saved CV can still have an outdated PDF. Preview
freshness compares the current render request with the successfully rendered request.
The numeric preview badge counts successful saves only. Rendering or download errors
appear in the shared workspace; AI generation/adaptation remains an explicit action.

Manage profiles opens **My CVs**. `CvProfileList.jsx` owns responsive browsing, search,
sorting and selection for both management and W1 branching. `CvEntry.jsx` owns the
bulk actions and optional job details and tailoring. A listed or preselected ID alone
does not open the workspace. `CreateCvView.jsx` reuses the guided review workspace
after a CV loads; switching keeps the editor mounted until the change is confirmed.
Managed CVs render once on opening, then use explicit preview updates and manual
saves. The 20-second and step-leave autosaves remain specific to guided creation.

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
