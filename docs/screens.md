# Stitch screen inventory

Each reference is the named directory’s code.html inside the nested Stitch export. Counts cover embedded images and controls, including links. A route denotes related functionality in the pilot, not visual equivalence. All exact comparisons are UNVERIFIED. Missing pages require both implementation and testing. Edge captured a related web state for each of the 48 references using synthetic local accounts. Shared panels such as profile/settings, inline messages and timeline cards are partial implementations. Capture IDs do not establish visual parity. For a repeatable comparison set PT_SCREENSHOTS to an empty local directory and run node authenticated.e2e.mjs in paktransparent-backend.

|Reference|Images / controls|Role|Web tab|Flutter|Dependency or gap|Testing|
|---|---|---|---|---|---|---|
|01_splash_screen|1 / 1|Shared|#welcome (partial)|Guide (partial)|Local assets or fallback icons|Visual match pending|
|02_onboarding_follow_public_spending|1 / 2|Shared|Guide (partial)|Guide (partial)|Spending introduction|Visual match pending|
|03_onboarding_monitor_development|1 / 3|Shared|Guide (partial)|Guide (partial)|Project introduction|Visual match pending|
|04_onboarding_citizen_accountability|1 / 2|Shared|Guide (partial)|Guide (partial)|Reporting introduction|Visual match pending|
|05_login_role_selection|1 / 11|Shared|access (partial)|Sign in (partial)|Alias login, officer authenticator, pilot server check and offline option|Visual match pending|
|06_citizen_registration|0 / 11|Shared|register (partial)|Citizen sign-up (partial)|Alias and confirmation, no email verification|Visual match pending|
|07_government_official_registration|0 / 11|Shared|profile (partial)|Profile (partial)|Private request, operator review only|Visual match pending|
|08_otp_verification|0 / 10|Shared|challenge (partial)|Official sign-in (partial)|Authenticator challenge, no citizen email OTP|Visual match pending|
|09_forgot_password|0 / 4|Shared|recover (partial)|Recovery dialog (partial)|Operator-issued citizen code|Visual match pending|
|10_reset_password|0 / 4|Shared|reset (partial)|Password dialog (partial)|One-time citizen reset|Visual match pending|
|11_citizen_home_dashboard|2 / 20|Citizen|#tab-dashboard (partial)|Partial|Public finance and desk|Related tab only|
|12_browse_government_projects|5 / 19|Citizen|projects (partial)|PublicExplorer (partial)|Search, document links and sort on web|Visual match pending|
|13_advanced_search_filters|0 / 19|Citizen|filters (partial)|Filter dialog (partial)|Budget and department filters|Visual match pending|
|14_project_details|1 / 11|Citizen|#tab-projects (partial)|Partial|Public finance and desk|Related tab only|
|15_project_map_view|0 / 12|Citizen|map (partial)|LocalityMap (partial)|Area matches only, no invented coordinates|Web navigation tested|
|16_project_documents|0 / 5|Citizen|documents (partial)|Public documents (partial)|Published source links only|Visual match pending|
|17_submit_citizen_report|0 / 10|Citizen|#tab-report (partial)|Partial|Desk and cases|Related tab only|
|18_report_review_confirmation|2 / 3|Citizen|reviewReport (partial)|Review dialog (partial)|Edit or confirm before POST|Visual match pending|
|19_my_reports|1 / 10|Citizen|#tab-my-reports (partial)|Partial|Desk and cases|Related tab only|
|20_report_details_tracking|0 / 2|Citizen|#tab-my-reports (partial)|Partial|Desk and cases|Related tab only|
|21_budget_comparison|0 / 10|Citizen|#tab-comparison (partial)|Partial|Public finance and desk|Related tab only|
|22_ai_powered_insights|0 / 10|Citizen|#tab-insights (partial)|Partial|Rule-based indicators only|Related tab only|
|23_analytics_dashboard|1 / 7|Citizen|#tab-analytics (partial)|Partial|Public finance and desk|Related tab only|
|24_qr_scanner|0 / 5|Citizen|#tab-scanner (partial)|ScanProject (partial)|Camera or manual ID, camera needs device testing|Related tab only|
|25_notifications|0 / 5|Citizen|updates (partial)|Updates (partial)|Followed report activity, no push delivery|Visual match pending|
|26_citizen_profile|0 / 10|Citizen|profile (partial)|Profile (partial)|Local alias, role and account controls|Visual match pending|
|27_settings|0 / 8|Citizen|#tab-profile (partial)|Partial|Session preferences only|Related tab only|
|28_urdu_language_interface_rtl|1 / 8|Citizen|#tab-dashboard (partial)|Partial|Public finance and desk|Related tab only|
|29_government_dashboard|0 / 13|Officer|government (partial)|ProposalDesk (partial)|Scoped proposal list; full tools on web|Visual match pending|
|30_government_project_management|0 / 10|Officer|proposalDesk (partial)|ProposalDesk (partial)|Proposal register, separate from published schemes|Visual match pending|
|31a_create_project_basic_info|0 / 9|Officer|proposalDesk (partial)|ProposalDesk (partial)|Mandated area and service|Visual match pending|
|31b_create_project_financial_info|0 / 5|Officer|proposalDesk (partial)|ProposalDesk (partial)|Proposed funding only|Visual match pending|
|31c_create_project_timeline_contractor|0 / 5|Officer|proposalDesk (partial)|ProposalDesk (partial)|Dates and proposed contractor|Visual match pending|
|31d_create_project_documents|0 / 3|Officer|proposalDesk (partial)|ProposalDesk (partial)|Document reference, no proposal files|Visual match pending|
|31e_create_project_review_submit|0 / 3|Officer|proposalDesk (partial)|ProposalDesk (partial)|Review and submit to SQLite|Visual match pending|
|32_government_project_details|0 / 7|Officer|proposalDesk (partial)|ProposalDesk (partial)|Details for department proposals|Visual match pending|
|33_update_project_progress|0 / 6|Officer|#tab-projects (partial)|Progress submission (partial)|Further ledger tools on web|Related tab only|
|34_budget_approval_management|0 / 5|Officer|proposalDesk (partial)|ProposalDesk (partial)|Independent scoped decision; existing statement review on web|Visual match pending|
|35_citizen_reports_management|0 / 8|Officer|#tab-community (partial)|Officer inbox (partial)|Further ledger tools on web|Related tab only|
|36_citizen_report_review|2 / 5|Officer|#tab-community (partial)|Claim and respond (partial)|Further ledger tools on web|Related tab only|
|37_official_audit_trail|0 / 6|Officer|#tab-audit (partial)|Audit log (partial)|Further ledger tools on web|Related tab only|
|38_contractor_directory|0 / 4|Officer|proposalDesk (partial)|ProposalDesk (partial)|Names from scoped proposals only|Visual match pending|
|39_contractor_profile|0 / 2|Officer|proposalDesk (partial)|ProposalDesk (partial)|Proposed work only, no verification|Visual match pending|
|40_government_financial_analytics|0 / 1|Officer|#tab-analytics (partial)|Analytics (partial)|Further ledger tools on web|Related tab only|
|41_official_profile_settings|0 / 8|Officer|profile (partial)|Profile (partial)|Scope and password management|Visual match pending|
|42_loading_offline_pilot_states|0 / 2|Shared|offline (partial)|OfflineBudget (partial)|Bundled public snapshot, no offline writes|Visual match pending|
|43_empty_access_states|0 / 1|Shared|projects (partial)|PublicExplorer (partial)|Filtered empty results, no dedicated access screen|Visual match pending|
|44_confirmation_error_dialogs|0 / 4|Shared|reviewReport (partial)|Review dialog (partial)|Report confirmation and upload states only|Visual match pending|
