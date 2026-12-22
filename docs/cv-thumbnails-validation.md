# CV design thumbnail validation (#36)

## Agreed scope

In the implementation dialogue, the user approved design thumbnails instead of
first-page PDF thumbnails: recognizing the template and saved color must not
require generating a PDF. This adjustment is recorded in issue #36.

The list uses the two bundled template sample images, lazily loaded, with teal
accents replaced by the saved theme color on a bounded 144 x 204 canvas.
Neutral text and paper remain unchanged. The visible “Design preview” label and
tooltip distinguish the sample from the CV's actual text and current PDF.
Consequently, these previews do not indicate PDF freshness. Saved design changes
update the image/color; unsaved editor changes are not represented in the list.
Unknown templates and failed images/display use a neutral document placeholder.
No document PDF, AI call, new endpoint or cross-document/user preview cache is
used. Document identity/design data come only from the existing authenticated
profile listing.

## Automated regression and build

- `cd frontend && npm run test:run`: 7 files, 45 tests passed.
- `cd frontend && npm run build`: passed; existing large-chunk warning remains.
- The frontend has no configured TypeScript/typechecking or lint script.
- Focused list regression checks document ID, lazy template source, saved color,
  design updates, imported color normalization/defaults, unknown-template
  placeholder and continued availability of Open CV.

## Shared-browser Playwright procedure

Use synthetic profiles through the public `CvProfileList` component boundary,
mounted with the actual Chakra provider/system and Vite modules in a temporary
shared browser tab. No persisted CVs are modified. The real My CVs composition
was also opened and its existing phase-1 synthetic CVs displayed real thumbnails.

Fixtures:

- `thumbnail-alpha`: HipsterCV, `#123ABC`, Engineer at Example Labs, applied.
- `thumbnail-beta`: AwesomeCV, `#FF0000`, base CV.
- `thumbnail-missing`: unknown template.

1. Use CDP device metrics override (device scale factor 1), verifying actual
   `innerWidth`/`innerHeight`, at 360 x 800 and 390 x 844 CSS px.
2. Sort by CV name, rapidly filter beta then alpha, and filter applied status.
   Check alpha still has its own color/template and Open CV receives alpha's ID.
3. Measure thumbnails, visible button/select/summary/checkbox-label touch targets
   and document scroll width.
4. Disable browser cache and add 500 ms network latency through CDP. Unmount and
   remount the fixture list, measure rows while images are unloaded and again
   after both canvases render. Restore cache/network settings afterward.
5. Update alpha's color to `#00AA00` at the same ID. Inspect actual canvas pixels
   for the new color, then change its template to AwesomeCV and check the source.
6. Dispatch the image error event, check the neutral accessible placeholder,
   unchanged row height, and continued ID-correct opening.
7. Restore the blue HipsterCV fixture and inspect a screenshot.

Measured results:

| CSS viewport | Thumbnail size | Horizontal document overflow | Undersized touch targets | Row shift on load |
| --- | --- | --- | --- | --- |
| 360 x 800 | 48 x 68 px | None (scroll width 360) | None | None |
| 390 x 844 | 48 x 68 px | None (scroll width 390) | None | None |

Same-ID color/template updates, status/search/sort identity, unknown-template and
image-error placeholders, opening after error and screenshot inspection passed.
The error placeholder retained alpha's 183.59375 px row height at 390 px.
Filtering and sorting caused zero backend resource requests. Desktop document
width was also checked at 1024 px with no horizontal overflow.

## Standards review

The requested Standards-only review covered all session commits against
`2454ed9f1c659157036541d5dc8e7c9f3d36c0d1`, using the frontend and information
architecture instructions. The second review axis was replaced by the browser
checks above as requested.

The review moved Canvas context acquisition into the display-error boundary,
so a blocked/throwing context cannot bypass the placeholder and error logging.
A shared-browser injected `SecurityError` confirmed the placeholder appears and
Open CV remains enabled; the original browser method was restored immediately.
Pixel scanning also avoids creating a temporary typed-array view for every pixel.
The focused neighboring list/controller/workspace tests (29) and build passed
after these corrections. No unresolved Standards findings remain.

An initial attempt using shared-browser request routing stalled template requests
and could not reliably remove its routes. That attempt is not counted as a pass;
the temporary routed tab is closed, and the successful component-boundary run
uses real local images and CDP latency rather than request routing.
