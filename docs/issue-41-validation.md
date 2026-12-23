# Issue 41: requirement evidence check

## Contract and ownership

The shared Job & AI panel offers **Check requirements**, not a percentage score.
The explicit, authenticated `POST /cv/check-requirements` request contains
`job_description`, `cv_text` (the current edited canonical content), `model` and
optional `lm_timeout`. It does not access profile storage or mutate a CV.

Each response row contains a requirement, `supported`, `weak` or
`not_mentioned`, an exact job quotation and an optional exact CV quotation.
Start/end offsets use Unicode code points, end-exclusive. The backend verifies
quotations before returning them. The response also contains `complete`,
`rejected_count` and `warning`. Each row is independently validated: valid rows
survive invalid quotes, fields or categories. Partial results have
`complete: false`, the rejected row count and a potential-cause warning; the UI
labels them **Incomplete requirement check** and offers **Retry requirement
check**. Rejected rows are not converted to `not_mentioned`.
Empty, malformed or wholly unverifiable responses fail explicitly with HTTP 502
and retry guidance; no invented quotation or percentage fallback is displayed.
Safe error details stay below the API client's 280-character traceback guard so
verification errors are not presented as LM Studio connection failures.
Missing evidence is not evidence of missing ability.

Verification first tries the exact source passage. A mapped comparison view
then handles Markdown punctuation escapes and paired inline strong emphasis in
job descriptions, and whitespace runs in either source. It does not remove CV
field paths, join passages, perform fuzzy matching or normalize Unicode
characters. Every returned quotation is the original contiguous source slice,
with its original Unicode code-point offsets, not the model's normalized text.
Ellipses joining separate education, expertise or language values remain invalid.
The collapsed **Source text used for this check** disclosure exposes the exact
captured job description and flattened current CV, including field paths.

The UI retains its captured sources and marks the result **out of date** after
job/CV changes, including edits during an in-flight request. Checking is manual;
retrying and changing tabs do not adapt, save or render a CV. Evidence is scoped
to the active document and resets when its workspace unmounts.

See the [ownership map](./frontend-workflow-ownership-map.md).

## Reproducible examples

Job description:

```text
Requirements:
Use Python for APIs.
Operate ML pipelines.
Manage Kubernetes clusters.
```

Current CV summary:

```text
Built Python APIs. Built ML pipelines.
```

Expected evidence: Python **Supported**, pipeline operation **Weak evidence**
(building does not establish operating), Kubernetes **Not mentioned**.

## Shared-browser checks (2026-12-23)

- Live authenticated API and shared My CVs workspace: all three categories
  returned by the configured local model. Expanded job quotations match lines
  2/3/4; CV quotations are the actual summary sentences. No invented quote.
- Controlled 502 at the requirement endpoint: explicit alert and enabled retry;
  subsequent live retry succeeded. Persisted summary, job description and
  revision remained unchanged (revision 1).
- Editing the current Content summary marks the result outdated. Clearing the
  job description names the missing input and disables the check. Restoring
  those exact sources restores freshness without another request.
- Desktop 1280 x 900 CSS px: document scroll width 1280. Inspected expanded
  evidence screenshot.
- Mobile 360 x 800: document scroll width 360; check button 318 x 44,
  requirement disclosures 308 x 59.20, return buttons 292 x 44 CSS px.
- Mobile 390 x 844: document scroll width 390; check button 348 x 44,
  disclosures 338 x 59.20 CSS px. Result survives Content / Job & AI switching.
- Touch opening/closing and Back to requirements tested with Chromium
  `Input.dispatchTouchEvent` and touch emulation on the shared page. The existing
  context lacks Playwright `hasTouch`, so `locator.tap()` alone is not usable.
  Screenshots inspected; numeric verdicts use DOM measurements, not image size.
- Standalone New CV: real five-step wizard, local-model generation and saving
  under a unique test-owned ID; the shared Job & AI check sends its generated
  current content and renders a controlled response.
- W1 boundary fixture: production orchestration view and state-machine hook,
  synthetic job/source and controlled parse/check responses. Choice -> create
  runs the actual wizard chain; checking after a Content edit sends the edited
  draft, not saved canonical content. Choice -> branch -> branch-review opens
  step 5 with **Adapt CV to new job** and zero automatic parse/check requests.
  The fixture bypasses search, authentication bootstrap, persisted source
  loading and autosave; it does not claim live search-to-W1 end-to-end coverage.
  Scraping is disabled in the running backend.
- After the final hook/guard revision, reloaded the shared page and repeated
  both mobile touch checks using controlled requirement responses: scroll widths
  360/390; check buttons 303/333 x 44; disclosures 293/323 x 59.19;
  return buttons 277/307 x 44 CSS px (available width varies with pane scrollbar).
- Temporary fixture unmounted/tab closed. All three exact test-owned persisted
  profiles deleted after stopping their controllers; 61 original profiles
  remain and no issue-41 test record remains. Original shared page and
  desktop/touch settings restored. A hook-order warning during hot replacement
  was cleared by reload; final fresh-page rendering succeeded.

## Mobile reproduction

1. Open a disposable CV in My CVs, then Job & AI. Set the sources above.
2. Run Check requirements and verify all three labels and the disclaimer.
3. At each mobile viewport, open each requirement, compare quotations with
   current source text, then use Back to requirements.
4. Measure every visible check/disclosure/return target in both dimensions:
   minimum 44 x 44 CSS px. Compare document scroll width to CSS viewport width.
5. Switch Content / Job & AI, edit CV content and then the job description:
   previous results must be labelled out of date, with no automatic check.
6. Exercise an endpoint failure, then retry; compare persisted content and
   revision before/after. Missing inputs must be named.

## Automated validation

Focused tests cover the API's three categories, missing inputs, authentication,
unverifiable/empty evidence and timeout errors, and the shared UI's manual start,
current edits, stale pending responses, missing inputs, retry isolation and
Unicode source-line locations.

Commands:

```sh
.venv/bin/python -m pytest backend/tests/test_requirement_check_api.py -q
cd frontend && npm run test:run -- src/components/CvJobAiPanel.test.jsx
cd frontend && npm run build
cd frontend && npm run test:run
.venv/bin/python -m pytest backend/tests -q
```

The frontend has no separate typecheck script; its production build is the
configured compile check. Pylance reports no diagnostics in the new service.

Final results: 57 frontend tests and 75 backend tests passed; frontend production
build passed. Existing dependency deprecation and bundle-size warnings remain.
The full suites caught an absent-draft guard and the API safe-log-extra
guardrail; both were fixed and the suites rerun successfully.

## Issue 56 regression validation (2026-12-23)

- API red/green: the reported architecture quotation in a JSON codeblock,
  Markdown escapes and bold labels, Unicode/whitespace offset mapping, mixed
  valid/invalid rows, invalid fields/categories, non-contiguous structured CV
  quotes, wholly invalid rows and malformed/empty JSON. The initial Markdown
  and mixed-result regressions both returned 502 before their fixes.
- Shared UI tests cover the partial-result warning, potential cause, retry,
  captured source disclosure and the real API client's verification-error
  presentation. Existing manual/current-edit/stale-result tests remain passing.
- Live original workspace: retry with the configured model succeeded with
  17 verified rows. A separate, local FastAPI TestClient replay used the issue's
  exact ten-row model answer and the actual current browser request sources:
  seven verified rows, three rejected CV quotations, `complete: false`.
  **Identifikation von Use Cases** remains `not_mentioned`. Every returned job
  and CV quotation equals its original source slice at the returned offsets.
- Replay boundary: the real API, schema, service, current-source request and UI
  remained in use; only model output and harness authentication were controlled.
  The harness was read-only and did not replace the running application backend.
  Original persisted CV content/revision remained unchanged; check/retry sent
  no application write, adaptation or PDF-render request.
- Standalone Create CV: actual five-step application flow, controlled parse
  response, real save and PDF render under an unused synthetic profile ID.
  Wholly invalid evidence showed the verification cause and retry, not LM Studio
  connection advice. Partial retry succeeded; editing the Content summary made
  the result stale without another check, and manual retry used the latest edit.
- W1 boundary fixture: actual orchestration view, shared wizard, editor and
  state-machine hook with a synthetic source. Choice -> create ran all five
  steps and only parsed on its AI CTA. Choice -> branch -> branch-review opened
  step 5, retained **Adapt CV to new job**, and sent zero automatic parse/check
  requests. Both paths displayed partial results and checked current Content
  edits after manual retry. Search, authentication bootstrap, persisted-source
  loading, autosave orchestration and PDF output were outside this fixture;
  no live search-to-W1 end-to-end claim is made.
- Final mobile layout: 360 x 800 and 390 x 844 CSS px, document scroll widths
  360/390. Check buttons 303/333 x 44; evidence disclosures 293/323 wide and
  at least 59.19 high; return buttons 277/307 x 44; source disclosure at least
  44 high. Touch expansion/return tested via CDP. The warning and quotations
  wrap legibly; expanding both full source texts introduces no page overflow.
  Desktop restored to its original 1286 x 792 CSS px; screenshots inspected.
- Fixture controllers stopped before deleting the exact synthetic saved
  profile. All 61 original profiles remain. Temporary tabs, request routes,
  fetch instrumentation, touch emulation and local replay server were removed;
  the original shared workspace remains usable.

Final automated results: **83 backend tests, 59 frontend tests passed**;
frontend production build passed. Pylance reports no diagnostics in the changed
service/schema. Existing deprecation and bundle-size warnings remain.
