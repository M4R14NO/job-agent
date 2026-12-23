# VS Code shared-browser constraints

## Emulation and screenshots

Use the shared page's CDP session for CSS device metrics and touch emulation when
the context does not support `tap()`. Scroll the named control into view, measure
its bounding box, and send Input.dispatchTouchEvent touchStart/touchEnd at its
center. Await the visible postcondition before collecting measurements.

The screenshot capture path can reset device metrics to the host viewport.
Read innerWidth/innerHeight immediately before and after a capture; restore the
requested metrics before further mobile actions. Keep DOM measurements as the
numerical evidence. A cropped host screenshot is not mobile layout evidence.

Reduced-height viewports demonstrate action reachability under limited space.
Report native screen-keyboard testing separately.

**Done:** dimensions, input method and postconditions agree with every claim.

## Request fixtures and cleanup

The shared browser may support page.route/fulfill while route removal across
separate tool calls does not actually stop interception. Verify cleanup with a
cache-disabled request at the exact original URL and compare it with the real
backend. A cache-busting query may bypass the fixture and give a false pass.

Prefer a reload-cleared page-local fetch wrapper when it covers the required
boundary. Use a test-owned temporary page for fixtures that must survive reload
when possible, and close that page after its controllers stop. Keep fixture
handlers and cleanup together when the integration retains handler identity.

If removal fails, report that limitation. Explicit pass-through handlers for only
the test-owned patterns can restore real service behavior; verify the exact URLs
again and distinguish pass-through restoration from removal. Preserve unrelated
routes and listeners.

Browser APIRequestContext may fail on unsupported Storage.getCookies. Use
page.evaluate with same-origin/credentialed fetch for authenticated probes;
keep credentials inside the browser.

**Done:** no synthetic response remains active, real service behavior is verified,
and any remaining interception is reported.
