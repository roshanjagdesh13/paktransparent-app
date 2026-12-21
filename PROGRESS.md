# Development checkpoint

The Android pilot can check server readiness before either role signs in. The Windows launcher connects a single authorized USB or wireless debugging device. See the operations guide. All 13 Flutter tests passed, including simulated disconnection and recovery. No public deployment or physical phone test is implied.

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

## Android pilot and map follow-up

The ARM64 debug APK rebuilt successfully with a verified v2 signature, Flutter kernel, four onboarding images and public snapshot. It requires Android 7 or later on ARM64. All 12 Flutter tests passed. Edge exercised eight roles at 320, 360, 390, 768, 1024 and 1440 in English and Urdu. The 48 exports have 48 corresponding web captures in the local review, including partial flows. Differences remain in the dashboard, report, analytics, settings and officer layouts. Flutter has no full screenshot comparison. The locality map keeps records without matching area names separate. QR camera operation and installation need a phone. No device was connected.

Choose **Explore public budgets offline** from sign-in for the bundled public snapshot. To connect the debug app to the PC, authorize USB debugging on one device and run `./paktransparent_flutter/connect-phone.ps1` from PowerShell in the repository. Add `-Install` to install the local build. The helper starts the loopback pilot if needed and forwards port 3100 until disconnection. No public server is configured.
