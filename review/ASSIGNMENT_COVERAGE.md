# Assignment Requirement Traceability Matrix

Statuses used: `PASS`, `PARTIAL`, `FAIL`, `UNVERIFIED`, `PERMITTED MOCK`.

| ID | Requirement | Implementation File(s) | API Endpoint | Test / Verification Evidence | Status | Remaining Issue |
|---|---|---|---|---|---|---|
| M-01 | Form Builder: create form with title & ordered questions | `frontend/src/app/workspace/create/page.tsx`, `frontend/src/app/builder/[id]/page.tsx`, `backend/main.py` | `POST /api/forms`, `PUT /api/forms/{id}` | `test_api.py` (`4/4` OK), `next build` | `PASS` | None |
| M-02 | Add, edit, reorder (drag-and-drop), delete questions | `LeftPagesPanel.tsx`, `CentralCanvas.tsx`, `RightSettingsPanel.tsx` | `PUT /api/forms/{id}` | Verified in `builder/[id]/page.tsx` + `dnd-kit` | `PASS` | None |
| M-03 | 8 mandatory question types (`short_text`, `long_text`, `multiple_choice`, `dropdown`, `email`, `number`, `yes_no`, `rating`) | `questionTypes.ts`, `FormElementsModal.tsx`, `CentralCanvas.tsx`, `f/[slug]/page.tsx`, `backend/main.py` | `POST /api/public/forms/{slug}/responses` | `test_api.py` validates required, email, number, NaN, rating, yes/no, choices | `PASS` | None |
| M-04 | Per-question settings (required, description/help text, live preview) | `RightSettingsPanel.tsx`, `CentralCanvas.tsx` | `PUT /api/forms/{id}` | Inspected & `next build` clean | `PASS` | None |
| M-05 | Form Management CRUD (list, status, count, rename, duplicate, delete, publish/unpublish, shareable link) | `workspace/page.tsx`, `FormsList.tsx`, `backend/main.py` | `GET/POST/PUT/DELETE /api/forms`, `/publish`, `/duplicate` | `test_api.py` + regression tests for partial count isolation & `jumpToQuestionId` remapping | `PASS` | None |
| M-06 | Public Respondent Flow (`/f/[slug]`, no auth, one-at-a-time, keyboard nav, progress, validation, thank-you) | `frontend/src/app/f/[slug]/page.tsx`, `backend/main.py` | `GET /api/public/forms/{slug}`, `POST /api/public/forms/{slug}/responses` | `test_api.py` + `tsc` + `next build` | `PASS` | None |
| M-07 | Results & Responses (table, individual view, summary stats, persistence) | `frontend/src/app/results/[id]/page.tsx`, `backend/main.py` | `GET /api/forms/{id}/responses` | `test_api.py` + `next build` | `PASS` | None |
| M-08 | Hosted Persistence (SQLite survives backend restart) | `backend/database.py`, `backend/libsql_adapter.py`, `backend/storage.py` | `GET /api/health` | `test_adapters.py` (`4/4` OK) locally; live Render returns `database: sqlite, storage: local` | `UNVERIFIED` | Set Turso & Cloudinary env vars in Render Dashboard |
| B-01 | Conditional Branching (`logicRules`, `alwaysGoTo`, `hideRules`, `calculations`) | `LogicModal.tsx`, `f/[slug]/page.tsx`, `backend/main.py` | `POST /api/public/forms/{slug}/responses` | `test_api.py` branching skip test | `PASS` | None |
| B-02 | Custom Themes (colors, fonts, background image, scrim, layoutMode) | `DesignDrawer.tsx`, `f/[slug]/page.tsx`, `backend/main.py` | `PUT /api/forms/{id}` | Verified `layoutMode` & `syncToContacts` persistence | `PASS` | None |
| B-03 | CSV Export (formula injection protection, escaping) | `results/[id]/page.tsx`, `backend/main.py` | `GET /api/forms/{id}/responses.csv`, `/api/contacts/export.csv` | `test_api.py` + `CONTACTS_E2E_OK` | `PASS` | None |
| B-04 | Partial Responses & Drop-off Analytics | `f/[slug]/page.tsx`, `results/[id]/page.tsx`, `backend/main.py` | `POST /api/public/forms/{slug}/partial`, `/events` | Verified partial isolation in `list_forms` | `PASS` | None |
| B-05 | File Upload (10 MB limit, sanitization, Cloudinary `authenticated` adapter) | `backend/storage.py`, `backend/main.py`, `f/[slug]/page.tsx` | `POST /api/public/forms/{slug}/upload`, `GET /api/uploads/{id}/{file}` | `test_adapters.py` (`4/4` OK) | `PARTIAL` | Needs Cloudinary creds on Render |
| B-06 | Dark Mode | `WorkspaceHeader.tsx`, `dark` theme classes | `localStorage` | Inspected | `PASS` | None |
| P-01 | External Payments / SMS / Email Delivery / HubSpot & Salesforce OAuth | `FormElementsModal.tsx`, `AutomationsView.tsx`, `Integrations` | `POST /api/automations/{id}/run` | Clearly labeled `Demo` / `Simulated` | `PERMITTED MOCK` | External provider keys optional |
