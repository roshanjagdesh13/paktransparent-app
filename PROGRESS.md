# Development checkpoint

Local baseline c16d31a preserves the previous pilot. Merge 34b6273 integrates origin/main through 2e429c0. The authorized publication target for this development checkpoint is codex/stitch-pilot. Verify the current remote hash with git ls-remote origin refs/heads/codex/stitch-pilot.

## Verified locally

- All 48 HTML files enumerated and parsed for screen names, images and controls. See [screen inventory](docs/screens.md). No raw reference exports are distributed.
- Web dashboard, budget summary, shortcuts, profile, language and motion controls, local fonts, phone navigation and shared styling updated. Flutter palette and allocation summary updated. The desktop layout extends phone references. National figures are labeled separately from local projects. AI estimates and fictional project statuses are excluded.
- The portfolio cover uses actual signed-out screenshots. Compare [before](docs/before-390.png) and [after](docs/after-390.png) at phone size or [before](docs/before-1440.png) and [after](docs/after-1440.png) at desktop size.
- Legacy API 19 passed. Pilot API, disk persistence and DOM 8 passed. Flutter widget tests 6 passed. Edge checked eight roles in English and Urdu at 320, 360, 768, 1024 and 1440 CSS pixels. Workflows run once per role. No physical phone connected.
- GET /health reads the SQLite routes table. Changing a password revokes sessions transactionally. Static resources are cached in process, so restart after editing assets.

## Remaining work

No complete screen-by-screen visual sign-off. Match every export, check localization and assistive technology, complete onboarding, verified identity and recovery, document workflows, map, notifications, account settings, project proposal wizard, contractor profiles, and native Flutter coverage. Unverified production builds, physical devices, performance targets, manual accessibility, Firefox and independent security review. The local pilot uses unencrypted SQLite and test identities. Real identity, approved jurisdiction data, evidence handling, backups, recovery exercises, hosting, HTTPS and independent review remain prerequisites. See TRACKER.md. No official affiliation or production authorization.

## Follow-up verification

GitHub accepted 4fcf468 on codex/stitch-pilot. A fresh clone matched the hash and passed npm ci and all eight API and DOM tests. The first clone browser run timed out during concurrent Android compilation. Android debug build blocked after JVM memory exhaustion. No release build verified. Local Chrome observed 1015, 202 and 249 ms to visible project cards and loaded fonts at 390, 768 and 1440 CSS pixels in one sequential run before the final phone CSS pass. These are local measurements with a warm cache on later loads. No HTTP or page errors observed. npm audit --omit=dev returned zero known vulnerabilities.

All 48 supplied HTML pages rendered locally for review with script execution and external requests disabled. Font and icon substitutions and unavailable external imagery limit fidelity. The dashboard was compared with export 11 and revised. The remaining pages still require individual comparison. No exact matches certified. The cover uses the updated signed-out layouts.

## Continuation from dcd1977

The two-stage Windows ARM64 debug build completed with Gradle 9.5.0 and JDK 27 after separating Dart compilation from Gradle, limiting the Gradle heap and capping child JVMs. The first successful package contained libflutter.so, the Dart kernel and the four local images. No physical phone or production signing verified.

Implemented the optional four-screen tour, role selection, separate citizen registration and officer authenticator step, operator-assisted single-use recovery, access requests without permission grants, project filters, published document links, editable report review, notifications and audit search. Native Flutter now includes profile and credential controls, project filtering, officer sign-in and proposal review. Five proposal steps save through the API to SQLite. Approval is restricted to the matching audit scope and cannot change public financial data. Contractor listings reflect department proposals only. See the inventory for differences.

The 8 API and DOM checks, 19 historical API tests and 10 Flutter widget tests passed during development. Browser checks included the submission and approval of a scoped proposal. Flutter analysis reported six deprecation notices. Reference comparisons of the tour, sign-in, review and proposal screens revealed differences in artwork, forms and spacing. Exact parity across 48 screens remains unverified. No production identity provider, external email, verified contractor registry, audited AI service, authoritative project coordinates or release signing is configured. No pilot data or unlicensed images are included in the publication.

## Regression checkpoint — December 23, 2026

On baseline `3b47d864`, the dependency audit identified two high findings in the DOM test dependency chain. The locked jsdom update removed those findings; a fresh npm audit returned zero known vulnerabilities. Optional guide art can be absent from a public checkout; the guide now checks its availability before assigning an image, and retains its original icon. A DOM assertion specifically verifies that missing-art fallback. No exported artwork or local records were added.

Local Node 24.24 / Chrome for Testing 160.0.8195.19 passed 7 pilot HTTP/data suites, 19 historical mocked API cases, 1 DOM suite, and the authenticated browser workflow across all eight roles, six viewport widths and both language modes. The first browser attempt crashed after five roles; the full unchanged rerun succeeded. Node's tested module coverage was 97.37% lines, 92.39% branches, and 97.78% functions (not whole-product coverage). SQLite integrity passed; no foreign-key violations. An in-memory synthetic loopback health probe (50 requests) had p95 2.57 ms, not a production load test.

The workflow adds Chromium and native checks to the existing backend checks. A debug APK build is only a packaging gate; physical-device behavior, production signing, live data, and visual equivalence of all 48 references remain unverified. Do not use real identities or allegations in the loopback pilot.
