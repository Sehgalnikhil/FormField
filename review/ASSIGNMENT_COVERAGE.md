# Assignment Coverage Matrix

| Req ID | Requirement | Frontend Files | Backend / DB | Verification | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| REQ-1 | Next.js (TypeScript) + Python FastAPI + SQLite | `frontend/package.json`, `backend/main.py`, `backend/database.py` | SQLite `typeform_clone.db` | `npm run build`, `test_api.py` | PASS |
| REQ-2 | Form Builder: title, ordered questions, add/edit/reorder (`dnd-kit`)/delete, live preview | `frontend/src/app/builder/[id]/page.tsx`, `frontend/src/components/builder/*` | `PUT /api/forms/{id}` | Playwright + `test_api.py` | PASS |
| REQ-3 | 8 mandatory question types (`short_text`, `long_text`, `multiple_choice`, `dropdown`, `email`, `number`, `yes_no`, `rating`) + required & description | `frontend/src/app/builder/[id]/page.tsx`, `frontend/src/app/f/[slug]/page.tsx` | `QuestionItem`, `submit_response` | `test_eight_mandatory_types_and_server_validation` | PASS |
| REQ-4 | Form Management CRUD: list, status, response count, create, rename, duplicate, delete, publish/unpublish, public link | `frontend/src/app/workspace/page.tsx`, `FormsList.tsx`, `FormsGrid.tsx`, `FormContextMenu.tsx` | `/api/forms*` | `test_full_form_and_response_lifecycle`, `test_duplicate_remaps_ids_and_mcp_rpc` | PASS |
| REQ-5 | Public Respondent Flow: no auth, one-at-a-time, transitions, progress bar, keyboard nav, client+server validation, thank-you screen | `frontend/src/app/f/[slug]/page.tsx`, `ContactSalesFlow.tsx` | `GET/POST /api/public/forms/{slug}*` | Playwright incognito E2E | PASS |
| REQ-6 | Results & Responses: table, individual view, summary stats, persistence | `frontend/src/app/results/[id]/page.tsx` | `GET /api/forms/{id}/responses` | Playwright + `test_api.py` | PASS |
| REQ-7 | Typeform UI/UX + landing + simplified demo auth + placeholders | `frontend/src/components/landing/*`, `frontend/src/app/signup/page.tsx` | `database.py` seed | Playwright desktop & mobile | PASS |
| BONUS-1 | Conditional branching / logic jumps | `builder/[id]/page.tsx`, `f/[slug]/page.tsx` | `get_reachable_question_ids` | `test_full_form_and_response_lifecycle` | BONUS VERIFIED |
| BONUS-2 | Custom themes (colors, fonts, bg image) | `builder/[id]/page.tsx`, `f/[slug]/page.tsx` | `forms.theme` JSON | `PUT /api/forms/{id}` | BONUS VERIFIED |
| BONUS-3 | CSV export with formula-injection protection | `results/[id]/page.tsx` | `GET /api/forms/{id}/responses.csv` | `test_eight_mandatory_types_and_server_validation` | BONUS VERIFIED |
| BONUS-4 | Partial responses & completion analytics | `f/[slug]/page.tsx`, `results/[id]/page.tsx` | `form_events`, `responses.is_partial` | `GET /api/forms/{id}/responses` | BONUS VERIFIED |
| BONUS-5 | File uploads | `f/[slug]/page.tsx` | `POST /api/public/forms/{slug}/upload` | Route + disk persistence | BONUS VERIFIED |
| BONUS-6 | Dark mode | `frontend/src/app/globals.css`, `ThemeModeToggle.tsx` | `localStorage` | Playwright dark mode audit | BONUS VERIFIED |
| MOCK-1 | Local Formfield AI template generator, voice dictation fallback, simulated CRM/Billing/Research Flow views | `AIAssistantPanel.tsx`, `AutomationsView.tsx`, `InsightsView.tsx`, `PagesView.tsx`, `ResearchFlowView.tsx` | `/api/forms/generate` | Disclosed in UI & `README.md` | PERMITTED MOCK |
