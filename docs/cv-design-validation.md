# Visual CV design selection (#37)

## Shared behavior

- Design uses the same named AwesomeCV/HipsterCV cards as the wizard's Template
  step, with a visible check, Selected text and `aria-pressed`.
- Design cards reuse the My CVs design thumbnail renderer with the current accent
  color. They are sample layouts, not the document's content or PDF freshness.
- Named presets and the dashed Custom picker share one wrapping palette. Custom
  has a palette icon, selection check and native color input; the selected color
  name/hex is also shown as text.
- Reset changes only the active template's accent and photo visibility. For
  HipsterCV it additionally restores Right / Huge / Large. It does not switch
  templates, remove uploaded photos, edit content/job fields or save other CVs.
- Photo is supported by both templates; header typography is HipsterCV-only and
  lives in a keyboard-accessible disclosure. Rendering disables design changes.
- Existing manual preview and autosave ownership is unchanged.

## Regression tests and build

Run:

```sh
cd frontend
npm run test:run -- src/components/CvReviewWorkspace.test.jsx src/components/CvProfileList.test.jsx src/components/cvNewbie/CvDraftWizard.test.js src/hooks/useW1CvWorkflowStateMachine.test.jsx src/workflow/contracts/w1CvWorkflowContract.test.js
npm run build
```

Result: 5 files / 45 tests passed; build passed. Existing Vite deprecation and
large-chunk warnings remain. Focused new cases cover named/recolored previews,
custom/preset selection, active-template reset isolation, unsupported settings
and disabled controls.

## Shared-browser Playwright checks

The running app at localhost:5173 was tested with a separately named synthetic
CV, copied from an existing synthetic fixture without changing its source.
Only issue37-prefixed test documents were saved.

1. Open My CVs, search for the test document, open Design and select HipsterCV.
2. Change a preset, custom hex and typography; save and reopen. Verify the active
   template, color, photo visibility and typography match the saved document.
3. Reset HipsterCV, save and compare the persisted content/job fields with their
   pre-reset values. Verify Blue / Right / Huge / Large and enabled visibility;
   content and job remain unchanged.
4. Switch to AwesomeCV, reset and check its Red default and absent Typography.
   Upload a local sample image, turn visibility off and save.
5. Explicitly Update preview for each template. Check the real successful render
   request's `accent_color_hex` / `awesome_color_hex`, photo visibility and
   supported header options. Switching mobile PDF/Edit views preserves selection.
6. At 360 x 800 and 390 x 844 CSS px, use CDP touch events on preset and Reset
   targets; fill the native color input to simulate the picker choosing a custom
   hex. Check wrapping cards/palette, actual viewport/document widths and every
   displayed Design button/input/select/summary target. Repeat after integrating
   Custom into the palette and recoloring the cards.
7. Inspect screenshots at mobile and 1280 x 900 desktop. Read actual thumbnail
   canvas pixels after selecting #123ABC: AwesomeCV had 90 matching accent pixels;
   HipsterCV had 4,797. Both cards immediately reflected the custom color.

| CSS viewport | Document scroll width | Custom picker target | Undersized Design targets |
| --- | --- | --- | --- |
| 360 x 800 | 360 px | 135.05 x 44 px | None |
| 390 x 844 | 390 px | 135.05 x 44 px | None |
| 1280 x 900 | 1280 px | Desktop palette checked visually | None observed |

### Create and W1 parity

Local job search is disabled and the configured AI-model endpoint returned 502.
Therefore a temporary shared-browser tab mounted the real `CreateCvView` and
`JobSearchCreateCvWorkflowView` with synthetic, already-generated review data,
the actual Chakra system, `useCreateCvWorkflowController` and
`useW1CvWorkflowStateMachine`. Profile saves and manual PDF rendering used the
real local backend; AI generation/search was not simulated as a successful run.

- Standalone Create: changing Design did not render a PDF; leaving step 5 saved
  the changed color, incremented the successful-save count and preserved Design
  on returning.
- W1 Create: the first dirty autosave completed 20,064 ms after controller mount.
  The only CV request during that interval was the successful profile PUT; no
  preview or AI request occurred, and the count became 1.
- W1 Branch-Review: entered step 5 with the exact `Adapt CV to new job` CTA, did
  not auto-adapt/render, reused the same Design UI and saved on step leave.
- A deliberately stale fixture revision produced a real 409 and an explicit
  save-error alert. The successful-save count stayed unchanged. Restoring the
  real revision allowed the next autosave to recover and increment it.

The second/spec review axis is replaced by these acceptance checks as requested.
Temporary test documents, browser fixture state and device emulation are removed
after validation.

## Standards review

A Standards-only review against `d22465b40a757fc60365873856e477a0bcd99cf8`
covered the task-owned diff and documented frontend/architecture rules.
No significant findings remain. Pre-existing untracked configuration, planning
and agent-skill files are excluded from this change.
