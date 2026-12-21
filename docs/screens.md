# Stitch screen inventory

Each reference is the named directory’s code.html inside the nested Stitch export. Counts cover embedded images and controls, including links. A route denotes related functionality in the pilot, not visual equivalence. All exact comparisons are UNVERIFIED. Missing pages require both implementation and testing. Edge exercised visible tabs, not every listed subflow.

|Reference|Images / controls|Role|Web tab|Flutter|Dependency or gap|Testing|
|---|---|---|---|---|---|---|
|01_splash_screen|1 / 1|Shared|Missing|Missing|Missing dedicated flow|Pending|
|02_onboarding_follow_public_spending|1 / 2|Shared|Missing|Missing|Missing dedicated flow|Pending|
|03_onboarding_monitor_development|1 / 3|Shared|Missing|Missing|Missing dedicated flow|Pending|
|04_onboarding_citizen_accountability|1 / 2|Shared|Missing|Missing|Missing dedicated flow|Pending|
|05_login_role_selection|1 / 11|Shared|#tab-access (partial)|Partial|Local alias authentication only|Related tab only|
|06_citizen_registration|0 / 11|Shared|#tab-access (partial)|Partial|Local alias authentication only|Related tab only|
|07_government_official_registration|0 / 11|Shared|Missing|Missing|Missing dedicated flow|Pending|
|08_otp_verification|0 / 10|Shared|#tab-access (partial)|Missing|Local alias authentication only|Related tab only|
|09_forgot_password|0 / 4|Shared|Missing|Missing|Missing dedicated flow|Pending|
|10_reset_password|0 / 4|Shared|Missing|Missing|Missing dedicated flow|Pending|
|11_citizen_home_dashboard|2 / 20|Citizen|#tab-dashboard (partial)|Partial|Public finance and desk|Related tab only|
|12_browse_government_projects|5 / 19|Citizen|#tab-projects (partial)|Partial|Public finance and desk|Related tab only|
|13_advanced_search_filters|0 / 19|Citizen|#tab-projects (partial)|Missing|Public finance and desk|Related tab only|
|14_project_details|1 / 11|Citizen|#tab-projects (partial)|Partial|Public finance and desk|Related tab only|
|15_project_map_view|0 / 12|Citizen|Missing|Missing|Missing dedicated flow|Pending|
|16_project_documents|0 / 5|Citizen|#tab-projects (partial)|Partial|Public finance and desk|Related tab only|
|17_submit_citizen_report|0 / 10|Citizen|#tab-report (partial)|Partial|Desk and cases|Related tab only|
|18_report_review_confirmation|2 / 3|Citizen|Missing|Missing|Missing dedicated flow|Pending|
|19_my_reports|1 / 10|Citizen|#tab-my-reports (partial)|Partial|Desk and cases|Related tab only|
|20_report_details_tracking|0 / 2|Citizen|#tab-my-reports (partial)|Partial|Desk and cases|Related tab only|
|21_budget_comparison|0 / 10|Citizen|#tab-comparison (partial)|Partial|Public finance and desk|Related tab only|
|22_ai_powered_insights|0 / 10|Citizen|#tab-insights (partial)|Partial|Rule-based indicators only|Related tab only|
|23_analytics_dashboard|1 / 7|Citizen|#tab-analytics (partial)|Partial|Public finance and desk|Related tab only|
|24_qr_scanner|0 / 5|Citizen|#tab-scanner (partial)|Missing|Local QR decoder|Related tab only|
|25_notifications|0 / 5|Citizen|#tab-community (partial)|Partial|Desk and cases|Related tab only|
|26_citizen_profile|0 / 10|Citizen|#tab-profile (partial)|Missing|Public finance and desk|Related tab only|
|27_settings|0 / 8|Citizen|#tab-profile (partial)|Partial|Session preferences only|Related tab only|
|28_urdu_language_interface_rtl|1 / 8|Citizen|#tab-dashboard (partial)|Partial|Public finance and desk|Related tab only|
|29_government_dashboard|0 / 13|Officer|#tab-government (partial)|Missing|Scoped desk and ledger|Related tab only|
|30_government_project_management|0 / 10|Officer|#tab-projects (partial)|Missing|Scoped desk and ledger|Related tab only|
|31a_create_project_basic_info|0 / 9|Officer|Missing|Missing|Missing dedicated flow|Pending|
|31b_create_project_financial_info|0 / 5|Officer|Missing|Missing|Missing dedicated flow|Pending|
|31c_create_project_timeline_contractor|0 / 5|Officer|Missing|Missing|Missing dedicated flow|Pending|
|31d_create_project_documents|0 / 3|Officer|Missing|Missing|Missing dedicated flow|Pending|
|31e_create_project_review_submit|0 / 3|Officer|Missing|Missing|Missing dedicated flow|Pending|
|32_government_project_details|0 / 7|Officer|#tab-projects (partial)|Missing|Scoped desk and ledger|Related tab only|
|33_update_project_progress|0 / 6|Officer|#tab-projects (partial)|Missing|Scoped desk and ledger|Related tab only|
|34_budget_approval_management|0 / 5|Officer|#tab-projects (partial)|Missing|Scoped desk and ledger|Related tab only|
|35_citizen_reports_management|0 / 8|Officer|#tab-community (partial)|Missing|Scoped desk and ledger|Related tab only|
|36_citizen_report_review|2 / 5|Officer|#tab-community (partial)|Missing|Scoped desk and ledger|Related tab only|
|37_official_audit_trail|0 / 6|Officer|#tab-audit (partial)|Missing|Scoped desk and ledger|Related tab only|
|38_contractor_directory|0 / 4|Officer|Missing|Missing|Missing dedicated flow|Pending|
|39_contractor_profile|0 / 2|Officer|Missing|Missing|Missing dedicated flow|Pending|
|40_government_financial_analytics|0 / 1|Officer|#tab-analytics (partial)|Missing|Scoped desk and ledger|Related tab only|
|41_official_profile_settings|0 / 8|Officer|#tab-profile (partial)|Missing|Scoped desk and ledger|Related tab only|
|42_loading_offline_pilot_states|0 / 2|Shared|Missing|Missing|Missing dedicated flow|Pending|
|43_empty_access_states|0 / 1|Shared|Missing|Missing|Missing dedicated flow|Pending|
|44_confirmation_error_dialogs|0 / 4|Shared|Missing|Missing|Missing dedicated flow|Pending|
