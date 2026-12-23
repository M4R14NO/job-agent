# Job fit to targeted passage (#43)

## Contract and regression seams

All workspaces reuse the Job fit panel, targeted-passage resolver and section
suggestion review: My CVs, standalone Create CV, W1 Create and W1 Branch-Review.
The targeted editor stays inside Job & AI rather than replacing the Content tab.
Opening it never requests a suggestion, saves, adapts or renders a PDF.

A verified quotation must fit inside exactly one complete editable canonical
field. Offsets are Unicode code points, including multiline fields. Missing,
cross-field or ambiguous mapping requires manual selection. Missing evidence
requires the user's own experience before generation. Job context is not proof.

Accept/Confirm changes only that field through the mounted Content editor.
The entire draft snapshot is checked again before applying. Source changes,
change-and-undo, CV switches, cancellation and late responses cannot overwrite
newer content. Accepted edits invalidate Job fit; Reject/Back restore the same
requirement, selection and scroll position. Existing incomplete-check warnings
remain explicit.

Agreed regression seams: the shared workspace/Job fit UI, the existing
`POST /cv/suggest-section` API, and the public autosave controller for a discovered
confirmed-revert bug. Tests cover exact bullet isolation and ID preservation,
multiline/emoji offsets, missing/manual targets, own experience, rejection,
late responses, and saving original wording again after a successful save.

## Commands

- `cd frontend && npm run test:run -- src/components/CvJobAiPanel.test.jsx src/components/CvSectionSuggestion.test.jsx src/components/CvReviewWorkspace.test.jsx src/hooks/useCreateCvWorkflowController.test.jsx`
- `cd backend && ../.venv/bin/python -m pytest tests/test_section_suggestion_api.py -q`
- `cd frontend && npm run build`
- Full suites: `cd frontend && npm run test:run`;
  `cd backend && ../.venv/bin/python -m pytest -q`.

There is no separate frontend typecheck script; Vite validates the module/JSX
boundary. The Pylance MCP signature check timed out/unavailable; Python callers
and request behavior were validated by the API tests.

Final runs: 73 frontend tests and 100 backend tests passed. Frontend build passed
with the existing bundle-size warning; backend emitted existing deprecation
warnings.

Post-commit Standards review identified duplicated source-version policy in the
view. The follow-up moves source capture, invalidation and acceptance guards into
the existing requirement-check hook; the view owns only navigation/focus/scroll.
The Spec review was explicitly replaced by the shared-browser acceptance below.
The follow-up passed 49 focused frontend tests and the build. A repeated
360 x 800 shared-browser check ignored a delayed proposal after job edits and
undo, then persisted only the target bullet on a fresh touch acceptance.
Previous evidence stays read-only while a replacement check is pending.

## Shared-browser evidence (2026-12-23)

Boundary: the existing authenticated shared page at localhost:5173. A live Job fit
request remained pending after 114 seconds. Deterministic responses substituted
only Job fit and section suggestion model responses. Create paths also substituted
parsing; W1 substituted disabled `/health` search availability and `/search` with
one synthetic job. The real App, wizard, W1 transitions, workspace, canonical
editor, profile storage, deterministic mapping and PDF renderer were exercised.
This is UI/controller acceptance with explicit service fixtures, not live-model
or live-job-search end-to-end certification.

- Desktop: 1280 x 900 CSS px, two comparison columns of about 222 px each.
  A desktop screenshot was inspected; the capture resets the shared browser to
  its host viewport, so it is not evidence of the requested mobile dimensions.
- My CVs: verified first-bullet navigation made zero suggestion requests until
  Suggest wording. Touch Reject restored the same requirement and its 300 px
  panel offset after the animation-frame restoration.
- 360 x 800: one comparison column; document scroll width 360 px. Target controls
  were 318 x 44 px; Accept/Edit/Reject 292 x 44 px; reason disclosure 282 x 44 px.
  Chromium touch events accepted an edited 1,920-character passage, confirmed in
  a 360 x 460 keyboard-height-reduced viewport. Saved job fields and all other
  meaningful content remained unchanged. Older null optional fields undergo
  the existing editor's null-to-empty-string normalization on save.
- 390 x 844: document scroll width 390 px. Target controls were 348 x 44 px;
  Accept/Edit/Reject 322 x 44 px; reason disclosure 312 x 44 px. Missing evidence
  required own experience and manual Summary selection. A 2,100-character edited
  suggestion was rejected by touch in a 390 x 504 reduced viewport. Content ->
  Job & AI retained the selected target; Reject focused Kubernetes again without
  a save/render request.
- Native phone screen keyboards are unavailable here. Reduced-height emulation
  verifies reachability, not a native keyboard interaction. Touch actions used
  Chromium Input.dispatchTouchEvent; the shared context does not enable tap().
- Standalone Create: confirmed acceptance saved only the first bullet and marked
  Job fit stale. Regular autosave ran without a PDF render.
- W1 Create at 360 px: exact target-only persistence and preserved job context.
  Two consecutive periodic saves were 20,002 ms apart, including a confirmed
  return to the initial wording. Step-leave save completed in 76 ms. No automatic
  PDF render occurred across those edits and saves.
- W1 Branch-Review at 390 px: entered step 5, exposed exactly
  **Adapt CV to new job**, and made zero automatic parse/rewrite requests.
  Touch acceptance persisted only the selected bullet; the source profile,
  including its revision and metadata, compared exactly unchanged.
- My CVs explicit Update preview returned 200, supplied the confirmed passage
  to the actual template renderer and showed a PDF canvas. Long passages remain
  subject to the existing deterministic mapping's output-length limits.
- Branch-Review also made zero automatic PDF renders after entry. Explicit
  Update preview returned 200 with both the accepted bullet and unchanged sibling
  in the renderer payload.

## Repeat and cleanup

1. Use unused synthetic IDs; save a source snapshot before opening a target.
2. Exercise evidence -> target -> comparison -> Reject/Accept at both viewports,
   wait for UI updates and the return animation frame before measuring position.
3. Compare persisted data independently after saving, not just the visible text.
4. Observe periodic and step-leave saves separately; trigger Update preview
   explicitly and inspect the renderer request and canvas.
5. Unmount the active workflow before deleting only its synthetic records.
   Remove the exact test routes/listeners, restore the search cache and viewport,
   reload, and verify every test ID still returns 404 after an autosave interval.

Verified cleanup: all four initial synthetic profiles returned 404 after 21 seconds.
The additional post-review synthetic profile was also deleted and returned 404.
The active workspace was unmounted, search cache and host viewport restored.
This integration's unroute/unrouteAll did not remove cross-call handlers:
explicit pass-through for only the five test-owned patterns restored real
backend behavior, verified on the exact uncached `/health` URL. Those passive
handlers remain; no synthetic response remains active. The shared-browser skill
now documents this limitation, exact-URL verification and capture/touch caveats.
