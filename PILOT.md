# Pakistan Transparent | audit and implementation plan
15 December 2026 • local evaluation only

## Baseline and risk order
The tracked tree contains two application directories. Repository-wide text scan, targeted source review and contact-sheet review of all 23 PNGs inform this assessment. This is not a line-by-line assurance review. README, START_HERE and FINAL_STATUS overstate readiness. FLUTTER_UI_DESIGN_GUIDE describes aspirational widgets and FLUTTER_INTEGRATION_GUIDE describes porting. Neither proves runtime integration.

1. Critical trust boundary. server.mjs is an actual Node HTTP API backed by JSON files. Registration accepts a role, OTP verification has a universal fallback and returns raw user data, demo logins and a signing fallback exist. Broadcasts and uploads need separate privacy review. Retire direct startup. Keep this code only for historical comparison. Do not import old credentials.
2. Integrity. Whole-file writes and a 500-entry mutable audit history cannot establish concurrent transaction integrity or durable oversight. api/*.ts services and state/* Zustand stores are separate reference logic outside the Node request path. public/app.js is another client. No authoritative link from financial figures to voted grants, disbursements or measurement books was established.
3. Flutter main.dart wires Provider, secure storage, preferences and API services. ProjectService and ReportService seed local lists from SampleData. Client security checks cannot confer government authority. Separate pilot sessions from demo state. Android scaffolding is present, no tracked iOS runner. Existing test.mjs mocks HTTP. No evidence of capacity, bilingual parity or production recovery.
4. Preserve the existing layouts and reference functionality separately. Default to an isolated pilot with no inherited sample records. No connection to any government system.

## Screen review and redesign backlog (reference order)
|PNG concept|Change required|
|---|---|
|AI budget insights|Replace unexplained percentage ring with cited findings and uncertainty|
|Urdu|Mirror directional controls, isolate Latin IDs and currency, test large script|
|Analytics|Replace empty charts with accessible tables and source dates|
|Budget comparison|Align year, unit, revised basis and transfer scope before bars|
|Citizen home|Put tracking and reporting before national totals|
|Citizen registration|Remove routine CNIC and phone collection|
|Report management|Keep status chips, add owner, overdue and evidence queue|
|Contractor|Replace rating with sourced awards and dispute status|
|Create project|Split long form into approval, location, quantities and procurement|
|Government home|Scope workload by mandate, highlight deadlines|
|Government registration|Use invitation and independent approval|
|Login|Derive role after authentication, remove unsupported trust badges|
|Audit trail|Provide event chronology with redacted actor designations|
|Onboarding spending|Explain release versus spend with a source|
|Onboarding progress|Label completion by verifier|
|Onboarding action|Explain confidentiality before submission|
|OTP|Use expiring challenges, permit paste and accessible errors|
|Project details|Separate certified quantities from contractor claims|
|QR|Keep manual ID entry and resolve only internal IDs|
|Search|Preserve filters on return and show coverage gaps|
|Settings|Expose language, text scale and notification controls|
|Splash|Avoid artificial delay and show offline state|
|Submit feedback|Separate public metadata from private description and evidence|

## Delivery gates and requirements
1. First exercise registration → scoped queue → acknowledgment → investigation → work → evidence reference → reporter review → closure or reopening. Reject cross-scope mutations, repeated support and skipped states. Pilot uses Node 24 built-ins and SQLite for one host, Flutter Material 3 client and same-origin web desk. Avoid dual writes. No extra state framework or distributed cache needed here.
2. Import only sourced financial records with year, accounting unit and revisions. Reconcile transfer pairs before publishing comparisons. Test balances and missing data.
3. Link scheme ID to approvals, tender, BOQ versions, contractor, schedule, measurements, variations and handover. Require inspected evidence and segregate payment approval.
4. Evaluate image assistance on independent sites and languages. Gate estimates on calibration and engineer review. Test financial alerts with documented advances.
5. Require signed mandates, licensed boundaries, privacy review, incident response, tested restores, abuse/load tests and Android/iOS accessibility acceptance before any external deployment. No rollout implied by passing a local test.

## Research and jurisdiction matrix
Treat each authority as a distinct organization. Model containment, administrative reporting, asset ownership, notice powers and escalation as separate effective-dated relations. Store instrument URL, section, approver, valid dates and boundary version per mandate. Resolve service + owner + location + date to one mandate. Zero or conflicting matches require restricted human triage. Never default to the nearest DC.

|Scope|Evidence and operational consequence|
|---|---|
|Federal|Use [Cabinet Division Rules of Business](https://cabinet.gov.pk/Detail/ZGUzMWFiODAtMzczYS00ZDE2LThjZWYtNjM1NjJlNjAyMGIz) to identify the division and attached organization. Ministerial policy and secretariat administration do not establish a field officer's signing powers.|
|Punjab|[Lahore DC functions](https://lahore.punjab.gov.pk/node/3348) include revenue supervision and responsibility through the Commissioner. Check [2025 local law](https://lgcd.punjab.gov.pk/system/files/PLGA_2025.pdf) and [rules](https://lgcd.punjab.gov.pk/rules) for notified areas and exclusions including cantonments.|
|Sindh|Use [2013 law](https://www.sindhlaws.gov.pk/setup/publications_SindhCode/PUB-NEW-18-000156.pdf) with [amendments including 2026](https://sindhlaws.gov.pk/SindhIndex.aspx). Distinguish taluka geography, town, corporation and union-level service ownership.|
|KP|[Village and neighbourhood councils](https://lgkp.gov.pk/pages/vcnc-local-gov) need distinct identifiers from tehsil authorities. Use the [year-specific PFC award](https://www.fmr.finance.gkp.pk/article/provincial-finance-commission-award-2026-27) for transfers.|
|Balochistan|[PBS provincial report §2.13](https://www.pbs.gov.pk/wp-content/uploads/2020/07/Provincial-Census-Report-2023-Balochistan.pdf#page=66) describes district and union councils. Confirm current urban and rural notifications before activation.|
|ICT|[DC functions](https://ictadministration.gov.pk/deputy-commissioner/) derive from multiple laws. Check CDA, municipal and sector ownership independently.|
|GB|[AGP report ch.14](https://agp.gov.pk/SiteImage/Policy/Audit%20Report%202025-26.pdf#page=129) describes LG&RDD council and development functions. Validate current rules and scheme custodian.|
|AJK|[ADP sector description](https://pndajk.gov.pk/ADP/2024-25/ADP%202024-25.pdf#page=159) includes rural roads and water schemes. Confirm implementing agency per scheme and year.|

These are research leads, not approved powers. Chief Secretary coordination, departmental secretary supervision, divisional Commissioner oversight, district DC coordination, ADC portfolio and AC subdivision work each require separate grants. Elected representatives may refer concerns. Metropolitan and municipal corporations, committees and union councils require notified service areas. Route roads by municipal/C&W/NHA asset register, water by utility/PHED, drains by sewerage or irrigation owner, schools and hospitals by operator versus works agency. Separate distribution utility from energy policy, pollution from waste collection, police from civil administration, revenue from development authority, disaster response from routine repairs. Finance and Planning review funding and scheme sanctions separately. Emergency intake needs an approved referral channel before launch.

## Source registry and publication gates
- [Federal budget brief](https://finance.gov.pk/budget/budget_2026_27/Budget_in_Brief.pdf) PDF for receipts, projected NFC shares, grants and estimates. [PSDP](https://pc.gov.pk/web/psdp) publishes programmes, authorizations and expenditure summaries. Match provincial Finance estimates and P&D ADPs by scheme and year. Separate recurrent and development heads. Capture sender and recipient against one transfer ID, eliminate internal flows in consolidated totals. Never add authorization to expenditure.
- [CGA](https://cga.gov.pk/) is an accounts integration lead. [AGP reports](https://www.agp.gov.pk/AuditReports) are audit publications. Record responses and disposition separately. Check [federal procurement rules](https://old.ppra.org.pk/Rules.asp) and [Punjab framework](https://ppra.punjab.gov.pk/legal_framework) separately for tender, evaluation and award disclosure. Verify other provincial regimes and amendments before publication.
- [Citizen Portal](https://www.citizenportal.gov.pk/) is a public service. No submission API authority established. [PBS census](https://www.pbs.gov.pk/wp-content/uploads/2020/07/National-Census-Report-2023.pdf) provides statistical context, not live ownership polygons. No authenticated feeds verified. For each import retain retrieval time, URL, checksum, page, units, parser version and dual reviewer signoff. Quarantine conflicts.
- [Pakistan Information Commission](https://rti.gov.pk/GoPInitiative) explains Article 19-A and qualified access. Require counsel to review federal and applicable provincial RTI exceptions, retention, procurement confidentiality and personal data before release. Default to restricted files, separate confidential identities, publish only redacted derivatives after human review. No legal compliance certification.
