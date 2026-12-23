# CV copy provenance (#44)

## Behavior

My CVs groups accessible saved documents by family. The first sorted match
determines group order. Each row appears once, parent before copies, with its
own update date. Each branch counts its direct copies and can be collapsed
independently. Continuous rails connect siblings across variable-height rows;
hovering or keyboard-focusing a document highlights its path to the root.
Search and status filters expand matching groups and mark nonmatches as
optional context. Select all targets only displayed matching saved documents.
Every row uses the shared editor's save/discard guard.

Workspace tokens, Chakra badges and Lucide icons distinguish relationships
from application status. Indentation stops at three levels (38 px steps on
desktop, 16 px on mobile); deeper copies name their direct parent.
Legacy documents without explicit provenance have no inferred origin. Missing
or inaccessible origins are neither named nor linked; traversal stops there.
Remaining copies can still be opened and edited.

The storage boundary retains `parent_profile_id`, `lineage_root_profile_id`,
`lineage_depth` and `branch_reason` when updating an existing identity, including
import overwrites and payloads omitting those fields. New identities get the
explicit origin supplied by the existing duplicate/save-as/job-copy owners.
CV names currently are document IDs: save-as under another name creates a new
identity, rather than renaming/reparenting the existing one. Content, section
labels and application edits never change a saved identity's provenance.

## Regression and build commands

```sh
.venv/bin/python -m pytest backend/tests/test_cv_storage.py -q
cd frontend
npm run test:run -- src/components/CvProfileList.test.jsx src/hooks/useCvProfilesController.test.jsx
npm run build
```

Focused tests cover persisted origin preservation, legacy updates, deletion,
independent base/copy/follow-up/sibling content, unavailable origins, and opening
related documents through the editor callback while search hides their rows.

## Grouped-list browser checks

At desktop, 360 x 800 and 390 x 844, search for a grandchild. Check dates,
toggle context and verify only matches have selection controls. Check document
and list width and 44 px minimum touch targets. Collapse/reopen an intermediate
branch by touch; siblings must stay visible. Verify hover and keyboard focus
highlight only the selected path, including rails past preceding siblings.

## Original disclosure acceptance checks (historical)

The real authenticated localhost app and backend were used in a new shared tab.
The previously shared tab timed out during navigation; no existing documents were
modified. Only unused `issue44-` IDs were created.

1. Create a synthetic base through the real profile API. Use My CVs Duplicate to
   create a copy, duplicate that copy, then duplicate the base again. Verify the
   saved direct parents: base -> first copy -> follow-up, and base -> sibling.
2. Open the first copy from the base's Copies disclosure. Edit Summary through
   Content and Save changes. Set a synthetic target job through Job & AI, save,
   and Create tailored copy. The real parse request returned 200; the new saved
   CV's parent was the first copy, not the base.
3. Save distinct follow-up/sibling content through the API. Attempt to change the
   first copy's origin while updating its company. The returned and reopened
   profile retained its original parent/root/depth. Read the base, first copy,
   follow-up, sibling and job copy independently to verify content isolation.
4. Extend the saved chain to depth 12 using synthetic API records. Search for
   only the deepest CV. Touch-open its disclosure, scroll to earlier origins and
   touch-open the base in the shared editor. Repeat at both required sizes.
   Touch-open the sibling from the base's disclosure and verify its independent
   Summary in the editor.
5. Check legacy and unavailable-origin records: no guessed/private names or
   links. Delete the synthetic base; refresh and open its remaining copy.
   Its disclosure contains direct copies but no deleted-origin link.
6. Check desktop at 1280 x 900 and inspect desktop/mobile screenshots. Measure
   CSS viewport dimensions and document width, not screenshot pixel dimensions.

| CSS viewport | Document scroll width | Origin buttons | Disclosure |
| --- | --- | --- | --- |
| 360 x 800 | 360 px | 245 x 44 px | 254 x 44 px |
| 390 x 844 | 390 px | 275 x 44 px | 284 x 44 px |
| 1280 x 900 | 1280 px | Direct copies available | Flat disclosure |

The final disclosure wording is checked again at both mobile sizes before
cleanup. The change does not alter preview/autosave timing or creation owners.

### Creation parity boundary

Standalone Create was exercised live from an existing edited-document session:
it started fresh at step 1 and reached step 5 through the shared chain with
Ready to create your CV, not the previous document. Generation was not invoked
because the existing default `newbie-cv` ID was already in the local library.

Live job search is disabled in the local health response. A temporary browser
mount therefore exercised the real `useW1CvWorkflowStateMachine` and
`JobSearchCreateCvWorkflowView`, with a synthetic selected job and the real saved
job-copy canonical. W1 create opened step 1; branch-review opened step 5 with the
exact Adapt CV to new job CTA. No parse/render requests occurred during the
1.2-second observation after entering branch-review. This is a view/state-machine
smoke test, not live job search or an autosave timing test.

The second/spec review axis is replaced by these Playwright checks as requested.
Fixture controllers are unmounted before deleting exact test-owned records.
Unrelated saved profiles are compared via a before/after checksum.

## Final results

- Full frontend suite: 11 files, 76 tests passed.
- Full backend suite: 101 tests passed.
- Frontend build passed; existing Vite chunk-size/deprecation and backend
  dependency deprecation warnings remain.
- Final mobile checks: 360/390 px document width respectively, minimum lineage
  button widths 245/275 px and minimum height 44 px. Touch opened a deep-chain
  origin at 390 x 844 after the final wording change.
- Cleanup: no test records remain; the checksum of all 61 unrelated saved
  profiles matches the pre-test checksum.
- Pylance diagnostics/syntax tools were unavailable due to MCP catalog timeouts.
  Python syntax is validated separately with the repository interpreter;
  no frontend typecheck script exists.
- Standards-only review of session commit `0ec5940` against
  `2f571b1330787dfcafe41594b3db30a68c0e722b`: no meaningful findings.
  The Spec axis was intentionally replaced by the browser acceptance checks.
