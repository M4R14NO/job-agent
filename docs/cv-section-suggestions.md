# Section wording suggestions (#42)

## Contract

The shared Content editor offers **Suggest wording** beside Summary and the
description/highlight fields of Experience, Education, Volunteer and Publications.
The same editor is used by My CVs, standalone Create CV, W1 Create and W1
Branch-Review, before and after the editable mapping is ready.

`POST /cv/suggest-section` is authenticated and read-only. It receives only the
selected passage, its label, model and timeout, and returns `suggestion` and
`reason`. It does not save, adapt, map or render a CV. The model is instructed to
retain meaning, language and facts. A conservative vocabulary/number check rejects
new content words or numbers not in the source passage; neutral grammatical
connectors are allowed. This intentionally rejects some valid synonyms rather
than admitting unsupported qualifications. Users can edit their own wording.
This is a wording aid, not a guarantee of semantic equivalence: the review UI
explicitly asks the user to check facts before confirming.

Job fit (#43) reuses this endpoint and review UI. Optional `requirement` and
`job_quote` fields supply context, never evidence. Optional `experience` contains
the user's own facts; only the selected passage and those facts expand the
allowed source vocabulary. An empty target passage requires supplied experience.
The job quotation alone must never authorize a new qualification.
When Job fit supplies `output_language`, the suggestion and reason are translated
instead of enforcing the input vocabulary. A second model call checks language
and factual support against just the passage and notes. Unsupported numbers and
unverified responses are rejected. This is not a substitute for human review.
Guided regeneration passes `previous_suggestion` for phrasing variety only,
never as evidence. Skills use a single label; bullets use action-led wording.

Original, proposed text and reason remain separate until Accept or Confirm edited
text. Reject and cancellation do not change the draft. Confirmation uses the
existing field-update callback, not an AI-specific save or preview mechanism.
Errors are visible and retryable. Changes to the passage invalidate the review,
including change-and-undo. CV switches, cancellation, unmount and superseded
requests invalidate late responses.

Create paths retain manual PDF updates, autosave every 20 seconds and on step
leave, and the successful-save-only preview badge. W1 Branch-Review remains at
step 5 with no automatic adaptation and **Adapt CV to new job**.

## Regression commands

- `cd frontend && npm run test:run -- src/components/CvSectionSuggestion.test.jsx src/components/CvReviewWorkspace.test.jsx`
- `cd frontend && npm run build`
- `cd backend && ../.venv/bin/python -m pytest tests/test_section_suggestion_api.py -q`
- Full suites: `cd frontend && npm run test:run`;
  `cd backend && ../.venv/bin/python -m pytest -q`.

This JavaScript frontend has no separate typechecking script; the existing Vite
build validates the module/JSX boundary.

## Browser acceptance procedure

Use an unused, synthetic CV ID and the shared authenticated page.

1. On desktop, generate a standalone draft, save its ID, open Summary and
   request a live suggestion. Verify original, proposal and reason, unchanged
   saved content before confirmation, and the absence of save/render requests
   caused by requesting or rejecting.
2. Confirm text, observe dirty status, then independently reopen/read the saved
   profile and compare all other sections and job context. Observe the 20-second
   autosave and step-leave save separately; update PDF explicitly.
3. Repeat through My CVs and both W1 routes. Branch-Review must open step 5
   without generation and keep its exact adaptation CTA.
4. At **360 x 800** and **390 x 844 CSS px**, check stacked Current/Suggested
   blocks, document scroll width no larger than the viewport, and each suggestion
   action at least **44 x 44 CSS px**. Edit long multiline text, scroll to Confirm
   or Reject, and test both actions with touch input.
5. Also test the editor with a keyboard-height-reduced viewport. This checks
   reachability when the visible area shrinks, but is not evidence of a native
   phone keyboard. Report that distinction if no real mobile keyboard is available.
6. Exercise an in-flight edit, CV switch, cancellation, rejected response and
   retry. Confirm that no other passage changes.
7. Stop test controllers/navigation before removing synthetic profiles; restore
   viewport/touch settings and the original page.

## Verified on 2026-12-23

- Frontend: 67 tests passed; build passed (existing bundle-size warning).
  Backend: 98 tests passed (existing dependency deprecation warnings).
- Shared authenticated browser, real local model, mapping, profile storage and PDF
  renderer. Standalone Create and My CVs were exercised live.
- W1 Create and Branch-Review used the real App, wizard and state machine.
  Only the disabled jobs-search boundary was substituted: `/health` advertised
  search availability in the browser and `/search` returned one synthetic job.
  Authentication, CV generation, suggestion requests, saving and PDF rendering
  remained real. This is not a live jobs-search end-to-end result.
- Desktop **1280 x 900**: two comparison columns. Mobile **360 x 800** and
  **390 x 844**: one column; document scroll widths exactly 360 and 390.
  Accept/Edit/Reject measured 90.52/60.31/76.50 px wide and 46.5 px high.
- Chromium touch events opened Edit and confirmed 3,120 characters at 360 px.
  Long edited text was rejected at 390 px. Confirm/Reject stayed reachable after
  scrolling in keyboard-height-reduced viewports of 360 x 460 and 390 x 504.
  A native phone screen keyboard was not available in the integrated browser.
- Two consecutive periodic saves were **20,002 ms** apart. No PDF render happened
  during those edits/saves. Step-leave saving completed in **123 ms**.
  A controlled failed save showed an explicit retryable error with badge 0;
  successful retry and step-leave save advanced the badge to 2.
- Explicit preview updates returned 200 and displayed a PDF canvas. The branch
  render request contained the confirmed summary. Branch-Review entered step 5
  with **Adapt CV to new job** and zero automatic parse/rewrite requests.
- Acceptance in My CVs and Branch-Review changed only the selected summary;
  all other canonical sections compared equal. The branch source stayed unchanged.
  Reopening My CVs after reload showed the persisted confirmed text.
- An in-flight edit was rejected as outdated; retry, editing and manual saving
  then succeeded. A live model proposal strengthening “working with” to
  “specializing in” was rejected by the source check. With explicit allowed
  vocabulary, the model correctly returned an unchanged passage and explanation.
- All three synthetic records were removed and still returned 404 after a reload
  and 21-second observation. Search cache, fixture flag, viewport and touch
  emulation were restored; the original shared page remains usable.
