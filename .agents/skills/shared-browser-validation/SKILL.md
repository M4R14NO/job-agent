---
name: shared-browser-validation
description: Validate frontend changes with Playwright in a shared browser. Use for desktop/mobile acceptance checks, touch interactions, or fixture-based validation when live dependencies are unavailable.
---

# Shared-browser validation

Build an evidence chain from user action to visible state, persisted state and
rendered output. A successful click or screenshot alone is not the verdict.

## 1. Map the contract

List the changed behavior, every consuming entry point, required viewports,
touch-target minimums, timing rules and fields that must remain unchanged.
Locate the shared UI/domain owners and existing renderers before introducing
parallel implementations. Separate editable state, saved state, sample previews
and generated documents: each needs its own observable.

**Done:** every acceptance requirement has a test action and a checkable outcome.

## 2. Choose the evidence boundary

Prefer the existing shared page and real application flow. Use uniquely named
synthetic records; check that their IDs are unused before creating them. Keep
before/after snapshots of the relevant fields and any source record.

If a dependency is unavailable, record the actual failure and choose explicitly:

- **Live:** the complete route and required services work.
- **Boundary fixture:** real views/controllers receive synthetic inputs; record
  which services, transitions and outputs remain real.
- **Blocked:** the required behavior cannot be exercised at the available boundary.

A boundary fixture proves behavior at that boundary, not live end-to-end success.
For temporary component mounting, read [fixture-boundaries.md](fixture-boundaries.md).
For VS Code shared-browser emulation or request interception, read
[shared-browser-constraints.md](shared-browser-constraints.md) before choosing tools.

**Done:** the boundary, test-owned resources and cleanup plan are explicit.

## 3. Act and await the postcondition

Use role/name locators, exact names where labels overlap, and visible-panel scope
when editors remain mounted while hidden.

Register request/response waiters before the triggering action. Then await the
expected UI state: a response can arrive before its body is processed or the UI
rerenders. Confirm persistence independently by reopening or reading the saved
record.

When an action times out, inspect its postcondition before repeating it; a toggle,
save or navigation may already have happened. Resume deferred tool executions
through their original result handle. Use keyboard activation only for controls
that support it, and retain separate touch checks when touch is required.

**Done:** the intended state transition is observed, not inferred from tool success.

## 4. Measure desktop and mobile

Test desktop as well as each required mobile viewport. Verify actual CSS viewport
dimensions after emulation; screenshot dimensions and device scale are not CSS px.
Check document scroll width against viewport width, and each required target's
width **and** height against the specified minimum.

Exercise wrapping, scrolling and touch actions. Switch panes/tabs and reopen the
document to check selection retention. Capture screenshots for layout judgment;
use DOM measurements for numerical requirements.

For native pickers, distinguish opening/operating the picker from filling its
input programmatically. State which interaction was actually tested.

**Done:** measurements and interactions pass at every required size, including
after the final UI revision.

## 5. Verify saving and rendering separately

- **Isolation:** reset changes only allowed fields; compare meaningful content,
  linked context and source records before/after.
- **Timing:** observe the specified interval from its actual scheduling origin.
  Distinguish periodic saves from step-leave/manual saves and duplicate no-ops.
- **Failure:** use a safe, controlled failure; verify an explicit error and that
  success counters advance only after a successful save.
- **Manual preview:** observe relevant requests over a bounded interval to prove
  editing does not render automatically, then trigger the explicit update.
- **Output:** inspect the renderer's actual request schema, which may differ from
  the persistence schema, and the successfully rendered result. For recolored
  canvas previews, inspect pixels as well as the screenshot; a color attribute
  alone does not prove recoloring.

**Done:** saved state, request behavior and rendered output agree, with protected
fields unchanged and negative assertions supported by observations.

## 6. Lock in the regression

Add focused tests for the changed behavior at the existing test boundary. Prefer
cases that would fail before the change; separate setup/probe mistakes from
product failures. Run the repository's smallest relevant test/build commands.
Repeat affected browser checks after user feedback changes the UI.

**Done:** the final implementation has passing regression/build evidence and
current browser evidence, with untested boundaries clearly labelled.

## 7. Restore and report

Stop fixture controllers before deleting their exact test-owned records, so
autosave cannot recreate them. Verify cleanup and unaffected records; restore
device/network settings and remove only your listeners, routes and temporary
tabs. Leave the original shared page usable.

Report changed behavior, commands/results, viewport measurements, evidence
boundary and remaining blockers. Keep task-specific IDs, screenshots and results
in the task report rather than this skill.

**Done:** cleanup is verified and every claimed pass has supporting evidence.
