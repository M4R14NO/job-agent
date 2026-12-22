# CV workspace Phase 1 validation (#34)

## Reproducible fixture and boundaries

Use only synthetic data:

```text
Alex Rivers
Machine Learning Engineer
alex@example.com
Berlin
Example Labs, 2020-present: Built reliable ML services.
MSc Computer Science, Example University, 2018-2020.
Python, SQL, Docker.
```

For deterministic browser runs, return a canonical `v1` profile with revision `0`
at the public `POST /cv/parse` boundary. Use those personal fields, one experience,
one education and one Engineering skill group with stable IDs and the above text
as `audit.raw_resume_text`. The My CVs/branch source fixture repeats the experience
eight times with distinct IDs (`exp-0` through `exp-7`, matching bullet IDs).
Save separate IDs: `workspace-phase1-alex-rivers`, `workspace-phase1-create`,
`workspace-phase1-w1-create`; branching produces a separate job-specific copy.
PDF mapping/rendering, profile saving, autosave and branching use the real backend.

The local backend has scraping disabled. W1 browser validation therefore enables
the UI via a browser-only `/health` response and supplies one `/search` result:
Machine Learning Engineer at Example Labs, Berlin, with description
"Build reliable machine learning services. Python, SQL and Docker required."
No backend configuration is changed and no live job search or AI quality is claimed.
Remove browser routes after the run.

## Browser procedure

Use the shared Job Agent browser, 100% zoom and device scale factor 1. Confirm
`window.innerWidth/innerHeight` equal the requested CSS dimensions before measuring.
If the shared browser retains device emulation, use a Playwright CDP session with
`Emulation.setDeviceMetricsOverride`, not only `page.setViewportSize`.

Repeat for My CVs, standalone Create CV, W1 Create and W1 Branch-Review:

1. Open/generate the fixture, confirm the CV ID dialog if present, and wait for a
   visible PDF canvas. Branch-review starts at step 5 without calling adaptation;
   use Update preview explicitly if no PDF is loaded.
2. At 1366 x 768 and 1170 x 734, measure the first canvas top and
   `.pdf-preview-pages` height. Require top <=130 and height >=600. Verify the first
   personal input is inside the viewport, both columns are visible and the document
   does not overflow horizontally or vertically.
3. Switch Content, Design and Job & AI. The first PDF canvas must keep the same top;
   no preview request is caused by tab selection. Check both template options and,
   by jumping back to step 1, the longer template-card titles.
4. Select All sections & order to ensure editor overflow. Set the visible tab
   panel's scrollTop to 150 and the PDF region's to 100. Each must retain its own
   offset without moving the other or scrolling the document. Reset both to zero.
5. At 360 x 800 and 390 x 844, select Edit CV then PDF preview. The first input or
   PDF beginning must be visible without scrolling the document in its chosen mode.
   Check visible buttons, switches, selects and disclosure summaries have touch
   targets >=44 x 44 and document scrollWidth equals the viewport width.
6. Check Design upload/removal and the visual photo switch. On mobile, open CV
   actions to reach Save, Download and `Adapt CV to new job` without adding a header
   row. Pane changes retain the editor and PDF.
7. Simulate keyboard-reduced space at 390 x 440, focus Homepage, and scroll it into
   view in the editor. Its bounding box must remain inside the viewport. This tests
   reduced viewport/focus reachability, not a physical-device software keyboard.
8. Jump back to CV text then review: both use the same step menu, no legacy stepper,
   and the mounted editor retains changes.
9. In My CVs, Back opens only the library; Back to editor restores the same editor.

## Measured results (2026-12-22)

All four entry paths passed the desktop geometry checks:

| CSS viewport | First PDF page y | Usable PDF height |
| --- | ---: | ---: |
| 1366 x 768 | 113 px | 654 px |
| 1170 x 734 | 113 px | 620 px |

The first input was visible (y approximately 273-279 on desktop). No document
overflow, no full-width update bar, and no PDF displacement on editor tab changes.
Independent scrolling was verified with the expanded all-sections editor.

| Mobile path | First input y | PDF beginning y |
| --- | ---: | ---: |
| My CVs, 360/390 px wide | 414.5 px | 273 px |
| Standalone Create, 360/390 px wide | 420.5 px | 273 px |
| W1 Create/Branch-Review, 360/390 px wide | 342 px | 194.5 px |

Both mobile heights passed the selected-mode visibility/overflow checks. Touch
targets passed; Homepage stayed visible in a 390 x 440 reduced viewport.

## Preview, saves and failures

- Create generates one initial preview; subsequent editing is manual-preview.
- Two real periodic saves were 20,002 ms apart; no automatic preview request
  occurred during a 43-second editing/autosave observation.
  Autosave remains every 20 seconds and on step leave. A real step-leave save
  persisted the edited last name before returning to review.
- A browser-injected profile-save 503 kept the successful-save badge unchanged
  (`1` before and after failure), retained the edit and exposed Retry save.
  Successful retry/step-leave saves advanced the badge (`2`, then `3`).
- A renderer 503 retained the old canvas and exposed the local error and Retry
  preview. Retry returned to Preview up to date.
- A parser 503 exposed the error beside Let AI write CV. Generation status and the
  busy action were reachable; deterministic retry produced the editable draft.
- W1 Branch-Review opened at Step 5 of 5 with no generation status, and its exact
  explicit action was `Adapt CV to new job`, also reachable in the mobile menu.

## Automated regression checks

```sh
cd frontend
npm run test:run -- src/components/CvReviewWorkspace.test.jsx
npm run test:run
npm run build
```

Focused tests cover compact navigation before generation/after returning to earlier
steps, Design-owned photo upload/visual switch, shared workspace actions and W1
branch-review invariants. This JavaScript frontend has no separate typecheck script;
the production build validates JSX/module compilation. Browser measurements cover
actual layout rather than static markup or CSS-string assertions.

Validation result: all 33 tests in four files passed and the frontend production
build succeeded. Existing Vite deprecation/chunk-size warnings remain unchanged.
