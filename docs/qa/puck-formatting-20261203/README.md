# Keep cluster formatting during user-location clearance

The reported pale count-only marker is the measured compact fallback in `useClusterPuckLayout`, rather than lost Mapbox graphics. When the full marker could not fit, the layout transaction emitted `compact: true`; both the shared measurement wrapper and Hybrid annotation then hid the normal presentation.

Clearance now changes only the coordinate. The original full marker remains visible, including venue graphics, category icons and event/special counts. Full-marker placement still uses measured bounds, the existing 56-point total displacement cap, 4-point puck gap, occupied neighbors and control-safe viewport. If no safe full-marker placement exists within that cap, retain the original coordinate and presentation without a leader. This deliberately prioritizes keeping the cluster information over guaranteed puck separation in physically constrained layouts.

No change to map camera, native location puck, tap delivery, callout behavior, venue rotation, paired ripples, startup cache, guest authentication, branding placement, native dependencies or backend settings.

## Verification

- Six relevant suites: 77 tests passed with the opt-in diagnostic observer enabled for its assertion suites. Coverage includes full-only displacement, refusal to substitute a smaller count when the full marker cannot fit, unchanged layouts, font/count changes, camera/touch invalidation, stale asynchronous projection/location rejection, expiry and Hybrid redraw/ripple behavior.
- TypeScript passed. Expo lint passed with 0 errors and 224 existing warnings. Whitespace check passed.
- `comparison.png` independently reviewed: actual Hybrid marker and shared measurement wrapper rendered through React Native Web, using the actual baseline/candidate layout hooks and browser-measured dimensions. Ordinary clearance preserves all rich content; a constrained fixture reproduces the baseline count-only fallback, while the candidate keeps the full marker. `RENDER.json` records decisions and geometry. Logos, map surface, location and projections are fixtures; this is not native Yoga/Mapbox or on-device adoption evidence.
- Render generation uses `render.cjs`, with fixture font and SVG adapters. Native animation timing is covered separately by the unchanged Hybrid tests, not asserted from the static render.

The iPhone's actual appearance and adoption remain pending user verification after publication. Only iOS Production is the release target for this iteration.

## Accepted baseline

Craig confirmed the released fix resolved the issue and requested that it become the new baseline. See ACCEPTED_BASELINE.json. Carry this fix and every earlier accepted change into future work. This confirmation covers iOS Production OTA 01a23e89; it does not establish adoption on other targets or independent footer verification.
