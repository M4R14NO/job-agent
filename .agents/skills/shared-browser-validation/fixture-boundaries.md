# Temporary component fixtures

Use this branch when a live route is blocked but a shared view/controller can be
tested independently. Keep the fixture in a temporary test-owned tab or the
repository's existing test harness.

## Mount the real boundary

1. Use the actual component, domain controller and design-system provider.
   Supply synthetic data at their public interfaces. Preserve the production
   timing configuration when timing is the requirement.
2. Identify parent responsibilities that the fixture bypasses: route entry,
   authentication, initial data loading or generation. Include those gaps in the
   verdict. A fixture that starts with a generated document has not tested its
   generation.
3. Keep service calls real where safe and relevant. Use isolated records for
   writes; read-only sample data is sufficient for visual-only checks.
4. Expose concise diagnostics for the state under test: active workflow state,
   render requests and successful saves. Support negative assertions with request
   observations, not just diagnostics that may omit a side effect.

**Done:** the fixture exercises production behavior without replacing the behavior
being asserted.

## React/dev-server integration

Reuse the exact module URLs the running app has loaded, including any bundler
version query. Inspect module exports before choosing named/default imports.
Unversioned optimized-dependency imports can load another provider/context
instance; resolve duplicate-runtime warnings before trusting fixture results.

Keep dependencies stable where production relies on referential identity.
Observe mount time when testing a mount-scheduled interval. Remount explicitly
between independent cases; rerendering the same keyed component may preserve
state, timers and an earlier baseline.

For asynchronous fixture controls such as restoring a saved revision, await both
the service result and the new UI/controller state before retrying. A response
event alone is not a state-update barrier.

**Done:** one coherent runtime owns the fixture, and each case has a known state
and scheduling origin.

## Exit the boundary

Unmount or close the fixture first, then delete its exact records and verify
they stay removed. Restore any settings changed by the fixture. Report separately
what passed here and what still requires the complete live route.
