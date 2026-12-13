# Changelog (Remediation & Feature Completion)

- **`4391aba` — Zero-Cost Persistence Adapters:** Added `backend/libsql_adapter.py` (Turso Hrana v2 HTTP), `backend/storage.py` (Cloudinary `type=authenticated` uploads), `uploads` table, and `FORMFIELD_REQUIRE_PERSISTENT_DB` / `FORMFIELD_REQUIRE_PERSISTENT_STORAGE` guards.
- **`e29e7df` — FormElementsModal Selection Fix:** Fixed focus-stealing `useEffect` dependencies, removed `busy={saving}` lock in builder, and added inline loading/error feedback.
- **`c2528fd` — 10 Verified Bug Fixes:** Excluded `is_partial = 1` from `responseCount` & `maxResponses`, remapped `jumpToQuestionId` & `hideRules` in `duplicate_form`, added `check_form_open` to `save_partial_response`, added `math.isfinite` check, returned `409` on slug conflict, hardened CSV formula injection & `Content-Disposition`, cleaned up orphaned `uploads` on form delete, added client `number`/`rating` validation & dynamic rating key shortcuts, and fixed draft preview handling.
- **`89a87ee` — 3 Persistent Modes:** Implemented `Universal`, `Classic`, and `Card` modes in `FormTheme`, `LeftPagesPanel`, `CentralCanvas`, and `/f/[slug]`.
- **`f963ebd` — Full Contacts:** Added email dedupe (`409`), `PUT /api/contacts/{id}`, `/api/contacts/export.csv`, list filtering, and real per-list counts.
- **`53eba31` — Live Automations:** Added `automations` & `automation_logs` tables, live trigger execution on form submission & contact creation, and execution logs UI.
- **`0250e1d` — FormField Rebrand & Pages Studio:** Rebranded `Typeform Clone` titles to `FormField`, added `pages` table, `/api/pages`, `/p/[slug]` public route, and live-preview Pages Studio.
- **`98f95a2` & `dd7c93e` — Formfield AI & UI Polish:** Added `backend/ai_engine.py`, `/api/ai/chat`, `/api/ai/copilot`, quick prompt chips, thinking state, Pages starter templates, and status filters.
- **`677de6a` — Team Invitations:** Added `workspace_invites` table, CRUD endpoints, role selector, shareable invite links, and revoke support.
- **`434590e` — Turn Responses into Contacts Modal:** Added property mapping modal with `Sync to contacts` toggle, amber mapping issue banner, and backend enforcement.
- **`b43d173` — Builder Modals & Quiz/Lead Modes:** Added `AccessibilityAuditModal`, `VersionHistoryModal` (`form_versions` table & restore), `FormSettingsModal` (General/Access/Language/Refs), and Lead Qualification / Knowledge Quiz / Match Quiz setup modes.
- **Current — 4-Pane Builder & Audit Deliverables:** Added `BuilderCopilotSidebar`, `Question | Form & Endings` tabs in `RightSettingsPanel`, `Expand to 8 questions` copilot command, and all 17 `review/` reports.
