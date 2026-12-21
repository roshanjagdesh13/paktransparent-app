# Local evaluation guide

Use disposable records only. The database is unencrypted and the repository may sync through OneDrive. Do not enter personal information, live credentials, official files or allegations. The loopback listener is for a single trusted machine. The pilot does not forward complaints outside the machine.

## Start and exercise

### Connecting the Android APK

The phone's localhost is the phone itself. Both roles require the Windows pilot. Run **Connect-PakTransparent.cmd** in the repository root. This works with the earlier APK too. Use only a trusted PC and fictional test data.

* For USB, enable Developer options and USB debugging, attach a data cable and approve this PC. Run the launcher. Wi-Fi is optional.
* For Android 11 or later on the same trusted Wi-Fi, enable Wireless debugging without plugging in the cable. Choose **W** in the launcher. On the phone select **Pair device with pairing code**. Enter the pairing address and code locally. Return to the main Wireless debugging page for the connection address, which uses a different port. Choose **R** to reconnect if needed.
* Keep the PC awake. Once the launcher confirms forwarding, tap **Check server connection** on the updated APK. On earlier builds, reopen the app. Create a test citizen account on first use. Officers need provisioning and an authenticator.
* Run the launcher again after disconnection. Debugging grants broad device access. Disable it and revoke PC authorization when finished. Port 3100 stays private. Without the PC, use **Explore public budgets offline** for read-only records.

### Repeatable UI checks

With development dependencies installed, run `npm run test:ui` for the DOM workflow and `npm run test:authenticated` for the headless Microsoft Edge checks. The latter uses an installed Edge browser and an in-memory pilot on a temporary loopback port. Both use disposable accounts and a fixed test clock for authenticator codes.

The Edge suite visits every visible navigation tab for a reporter, verified neighbor, jurisdiction checker, department officer, inspector, contractor, finance officer and reviewer. It checks horizontal bounds at 320, 360, 390, 768, 1024 and 1440 CSS pixels in both language modes. It also runs a connected workflow from reporting through financial review. Workflow actions run once per relevant role. Geometry checks cannot detect every overlap, typography difference or device-specific behavior.

Run `flutter test` from `paktransparent_flutter` for the citizen pilot widget suite. Flutter supports officer sign-in, proposal entry and review. Use the web portal for inspections, case administration and ledger actions. The historical Flutter screens under the separate default entry point are outside this test suite.

### Local pilot setup

On this Windows workstation, `npm run start:windows` enables the media vault through PowerShell 7. It uses an existing PT_EVIDENCE_KEY or creates a per-user DPAPI-protected key in %LOCALAPPDATA%\PakistanTransparent\quarantine.dpapi. Keep this file with the Windows user profile. Run `pwsh -NoProfile -File ./local-pilot.ps1 -VerifyEvidence` to verify retained entries. The database itself is still in the working folder. Use test media only. The ordinary `npm start` leaves uploads disabled unless a key is provided.

From paktransparent-backend with Node 24.19 (tested), run `node --test pilot.test.mjs` then `node pilot.mjs`. The pilot uses built-ins. No dependency install is required. Open [the desk](http://127.0.0.1:3100/). Use the same working directory for every CLI command. Stop with Ctrl+C in the hosting terminal. Old server.mjs direct startup is disabled. Old JSON data, frontend routes and test.mjs are separate historical artifacts.

Run both test files with `npm test`. The [development tracker](../TRACKER.md) records official document sources and limitations. Historical demo rows in existing databases are preserved. New reporting choices hide Demo North and South.

1. Create a disposable citizen alias with 3–40 lowercase ASCII letters, digits, underscores or hyphens and a unique 12–128 character test password. File a Bagh-e-Naran Roundabout damaged-road report. Keep it restricted unless testing community voting. Save the ID.
2. To test support, create another alias. The trusted local operator runs `node pilot.mjs verify second_alias` after checking eligibility. Refresh the second account. Only verified non-authors may support open shared cases. This flag simulates approval and cannot establish a unique human identity.
3. For a test officer, independently review the intended scope. Use a fresh disposable 20-byte authenticator key. The following PowerShell example prints its Base32 representation once for manual entry into a test authenticator (time-based, SHA1, six digits, 30 seconds). Keep this console private. Use a new alias per scope. No public officer registration exists.

```powershell
$env:PT_SECRET = node -e "console.log(require('node:crypto').randomBytes(20).toString('hex'))"
node -e "console.log([...Buffer.from(process.env.PT_SECRET,'hex')].map(n=>n.toString(2).padStart(8,'0')).join('').match(/.{5}/g).map(v=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[parseInt(v,2)]).join(''))"
$env:PT_PASSWORD = Read-Host 'Disposable officer password' -MaskInput
try { node pilot.mjs officer road_test 'Peshawar Development Authority · Internal Roads' }
finally { $env:PT_PASSWORD = $null; $env:PT_SECRET = $null }
```

4. Sign in through the web desk. Record acknowledgment, investigation and work with a note each. Submit a reference such as `REF-123 inspected test site`. A reference is only syntax checked. Sign back in as the reporter and review the note. Accept then close, or reopen with a reason. Inspect overdue cases as a separate officer in PDA · pilot review. Reviewers have read access only.
5. Flutter is an alternate entry point. With Flutter installed, run `flutter pub get` in paktransparent_flutter, then `flutter run -t lib/pilot.dart --dart-define=PILOT_URL=http://10.0.2.2:3100` for the Android emulator. The original main.dart remains a separate demo. Test large text, RTL, expired sessions and connection loss. Some server-generated text remains English. Mobile execution and iOS configuration remain unverified.

## Peshawar extension

Use the same JSON POST contract for these paths. The desk exposes available actions per user. All authority names designate internal test scopes.

|Path|Fields and effect|
|---|---|
|/follow|id, enabled boolean. Setting true also acknowledges updates through now.|
|/task|id, claim boolean and reason in note when releasing. The active owner or escalated reviewer can release a claim.|
|/response|id, reply from publicReplies. Shared active cases only. Never include private notes.|
|/affected|id, enabled boolean. Verified non-authors on shared active cases.|
|/route|id, confirmed area, note of at least ten characters. Only Peshawar · jurisdiction check may move a pending case to a supported asset in the same service. Original due time remains.|
|/link|id, scheme, basis of at least ten characters. Owner, area and service must match.|
|/inspect|scheme id as id, revision starting at zero, reference, quantities array in BOQ order. Inspection · OWNER scope.|
|/progress|scheme id as id, seq starting at zero per source, percent from 0 to 100 and public document reference. The server assigns the source according to the account.|
|/finance|scheme id as id, seq, document, revised, released, committed, spent, advance. Cumulative PKR balances. Finance · OWNER scope.|
|/review|scheme id as id, pending seq, decision Accepted or Returned and note. Audit · OWNER scope. Local display review only.|
|/evidence|case id as id, base64 content, captured epoch milliseconds, optional gps array [latitude, longitude]. Authenticated requests up to 16 MiB plus 8 KiB JSON overhead.|

Replace OWNER with the exact service owner from peshawar.mjs. For example, use `Inspection · National Highway Authority`. Supply matching area and service on a manual snapshot for linking. Add boq and specification references for inspection entry. Optional fields include contract, contractorName, deadline (YYYY-MM-DD), planned, government and contractor percentages. The alert rules use 15 percentage points for report gaps, 20 percent for upward revisions and Pakistan end-of-day for schedule flags. No release, payment or formal audit opinion is issued.

Evidence intake is disabled unless PT_EVIDENCE_KEY contains a 32-byte hex key. For temporary disposable testing in a dedicated shell set `$env:PT_EVIDENCE_KEY = node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` before starting. Keep the same key securely outside the workspace for any retained database. Losing it prevents further valid additions. Run `node pilot.mjs check-evidence` with that key to check the HMAC chain and record the head separately. Truncation requires an independent prior checkpoint to detect. JPEG (4 MiB) and selected MP4 (12 MiB) signatures only. Maximum ten files per account per case. No download, publication or automatic verification. Full case data and login secrets outside the media vault remain unencrypted.

GET /public/finance returns document extracts only, without authentication. It excludes manual scheme records, cases and evidence. POST /cases also accepts a hazard from desk.hazards. A self-reported safety hazard gives Critical priority and a maximum four-hour test deadline irrespective of vote count. This is unverified and does not contact emergency services. Trending counts votes in the previous seven days. Claims reserve work updates for the current assignee. Unclaimed tasks still allow the existing scope-based workflow.

A `Contract · SCHEME_ID` scope is available only for a published manual scheme with a contract reference. It submits contractor claims for that single scheme. The owner desk records government reports. The contractor cannot see confidential complaint data. These accounts cannot change inspection quantities. Compare reported percentages to weighted measurements on the monitoring card. Expanding its comparison shows the net advance adjustment, evidence reference and outstanding quantities.

## HTTP contract

Use JSON objects by POST with application/json, at most 8192 decoded characters. Except register and login, send Authorization Bearer with the returned token. Dates use epoch milliseconds. Successful responses use 200. Errors have an error string and 400 validation, 401 session, 403 authorization, 404 missing record, 409 conflict, 413 size, 415 media or 429 throttling. Refresh on conflicts. Never retry a decision blindly.

|Path|Body|Result|
|---|---|---|
|/register|name, password only|registered|
|/login|name, password, code for officers|opaque one-hour token|
|/desk|{}|scope, verified, levels, routes, cases with allowed actions and version, schemes|
|/cases|area, service from routes, level, description 10–1500, private boolean|id, duplicate flag on same author's matching open description|
|/vote|id, level|{}|
|/action|id, version, action from desk, note 5–1000|{}|
|/logout|{}|revokes current session|

The executable schema is in pilot.mjs. Users have many sessions and authored cases. Each case snapshots a unique area/service mandate, has many chronological events and at most one vote per account. Schemes are independent immutable snapshots. Scope names are the pilot authorization boundary. A shared utility can own several areas. Changes to mandates require operator review of existing cases and grants. The example routes are seeded at startup.

## Financial import and monitoring

Trusted local operators can run `node pilot.mjs publish path-to-snapshot.json`. Everything imported is visible to every signed-in account. Use only publishable fictional test inputs. Required keys are id (unique scheme-year), title, year, owner (existing service desk), source (document and page), fund, original, approved, revised, released, committed, spent, advance and items. Supply whole nonnegative PKR. Use outstanding commitments and the documented unearned advance portion already included in spent. Omit import if values are unknown. Each item requires a unique name, unit, measurement record reference, positive target, cumulative verified quantity within target and positive integer weight. Weights total 100. No government records ship with the pilot.

Remaining cash equals releases less expenditure. Gross financial progress equals expenditure divided by approved amount. Recorded physical progress sums each weight times verified quantity divided by target. A gap above 15 percentage points after subtracting the documented advance from spending triggers review. Also flag spend above releases or revised provision. Thresholds are illustrative. Investigate material purchases, mobilization and payment schedules before drawing conclusions. The chart caps at 100 with the actual figure printed. Measurements are manually supplied and unverified. No automatic certification, cross-year aggregation or transfer netting is performed.

## Policy and scale boundaries

Severity contributes 0–3. Each verified support adds 1–4 units. Every eight units add one level up to two. Each seven elapsed days adds a level up to two. Cap overall at Critical. Reported Critical has an immediate four-hour maximum target. Other targets are 24 or 72 hours from submission. These are simulated clock hours, fixed at intake, renewed on reopening. The minute sweep grants the configured reviewer visibility once per overdue cycle and logs the event. There is no external notification. No SLA runs during citizen review.

|Role|Allowed design scope|State|
|---|---|---|
|Citizen|Own case and shared metadata, verification and dispute|Pilot|
|Desk officer|Assigned area/service cases until reporter review|Pilot|
|Review desk|Escalated cases only|Pilot|
|Operator|Local database, verification, officer provisioning, import|Trusted machine access|
|Council, AC, ADC, DC, Commissioner|Explicit geographic notice and referral grants only|Future|
|Department, provincial, federal head|Delegated service performance and assignments|Future|
|Contractor / director|Contract submissions / sanctioned scheme management|Future|
|Engineer / inspector|Signed measurements / independent inspection|Future|
|Finance / audit|Ledger reconciliation / read-only findings|Future|
|Administrator|Two-person mandate and account approval, no business signoff|Future|

Before deployment replace the single-machine store with migrations, PostgreSQL row policies and PostGIS indexed versioned boundaries. Add key-managed encryption, TLS, protected MFA enrollment, account recovery and revocation, concurrent request limits, cursor paging and monitored job queues. Sessions store token digests. Passwords use [Node Argon2id](https://nodejs.org/download/release/latest-v25.x/docs/api/crypto.html) with 64 MiB and three passes. Plaintext MFA seeds, mutable event rows, broad local operator access and full-list queries prevent production use. Require signed externally anchored audit checkpoints, sanitized telemetry, retention schedules by record class, tested encrypted backups and restore drills. For a local backup stop all writers before copying the SQLite database into an access-controlled location. Validate a restored copy using integrity_check and foreign_key_check in isolation.

## Future acceptance tests

- Evidence moves through quarantine, file limits, malware scanning, canonical decoding, original hash and perceptual duplicate checks. Preserve timestamp and location uncertainty, strip metadata and redact faces and plates before restricted human release. Bind each signed measurement to BOQ revision, inspector and work segment. Reject duplicate segment credit.
- Evaluate stage classification on held-out districts, dates and contractors. Publish precision, recall, calibration and abstention by stage. Compare estimates against independent measured quantities with absolute percentage-point error. Require site inspection for hidden layers, strength, quality or conflicting evidence. Show citizen observations, contractor claims, model interval and engineering certification separately.
- Restrict a future assistant to permission-filtered approved records with document/page citations and explicit missing-data answers. Evaluate English, Urdu and Roman Urdu for retrieval, numeric consistency and leakage. Map only approved coarse locations with coverage dates. Suppress small groups. Report resolution within a fixed intake cohort, first acknowledgment latency and overdue share with denominators and reopened cases. Avoid ranking unequal caseloads.
- Test concurrent votes and transitions, notification idempotency and opt-outs, officer transfer and revocation, private record isolation, low bandwidth, keyboard and screen-reader navigation, backup recovery and load at agreed peak volumes. These remain release gates.

## Account and proposal operations

Citizen aliases may request one department from Profile. Run `node pilot.mjs requests` locally to see pending requests. A request grants no authority. Separately verify an operator and provision a distinct officer identity using the scoped process above. This pilot has no external identity provider or email service.

Only after independently checking control of a disposable citizen account, run `node pilot.mjs recover ALIAS` in a private operator console. Give the account holder the single-use code privately. It expires after ten minutes. Issuing a replacement invalidates the previous code. Password changes and recovery revoke every active session. No officer reset or public recovery issuance endpoint is provided.

Department operators may submit proposals for their own non-triage routes. The matching Audit scope may approve or return a pending proposal once. Decisions are local records only. No funds move and no measured project is published. The contractor directory is derived from scoped proposals. Supporting documents are references only. Schema initialization adds proposals, access_requests and recovery tables on server startup.

The four illustration files are optional. Run `node import-art.mjs` locally from this directory with the supplied nested export folder present before starting the server or building Flutter. They are ignored by Git. Without them the UI uses icons. Open /#welcome for the tour. Set PT_SCREENSHOTS to a temporary directory to capture fictional Edge workflow screenshots in the authenticated suite.
