# Interview Guide — Formfield Codebase Walkthrough

## Core Architecture
- **Why Next.js App Router (`frontend/`)**: Provides clean route-based code splitting (`/`, `/mcp`, `/signup`, `/workspace`, `/builder/[id]`, `/f/[slug]`, `/results/[id]`) with React 19 and TypeScript.
- **Why FastAPI (`backend/main.py`)**: Typed Pydantic request validation, automatic OpenAPI docs (`/docs`), fast JSON serialization, and clean SQLite integration.
- **Why SQLite (`backend/database.py`)**: Zero-config relational database with `PRAGMA foreign_keys = ON`, `ON DELETE CASCADE`, and JSON columns (`questions`, `theme`, `answers`) for flexible question schemas.

## Key Execution Flows
- **Autosave & Race Safety (`frontend/src/app/builder/[id]/page.tsx`)**: Edits update `latestFormRef` immediately and debounce `PUT /api/forms/{id}` by `450ms`. `saveSeqRef` increments per request so out-of-order responses never overwrite newer `saving`/`savedAt`/`error` state. `handlePublishToggle` cancels pending timers and saves latest edits + `status='published'` atomically.
- **Conditional Branching (`backend/main.py:get_reachable_question_ids` & `f/[slug]/page.tsx`)**: Evaluates `logicRules` and `alwaysGoTo` deterministically on both client (navigation) and server (validation skips unreachable questions).
- **Analytics & CSV (`backend/main.py:get_form_responses`, `export_responses_csv`)**: Joins `responses` and `form_events` to compute `totalViews`, `completedCount`, `completionRate`, `avgDurationSec`, and `partialCount`, and neutralizes spreadsheet formulas via `safe_csv_cell()`.

## 40 Technical Interview Questions & Repo-Specific Answers

### Architecture & Stack
1. **Why separate `frontend/` (Next.js) and `backend/` (FastAPI) instead of Next.js API routes?** FastAPI provides Python-native Pydantic validation, clean separation of backend services, and meets the assignment's Python + SQLite requirement.
2. **How does the frontend resolve the backend URL across environments?** `frontend/src/lib/api.ts` reads `process.env.NEXT_PUBLIC_API_URL` and falls back to `http://127.0.0.1:8008` locally.
3. **Why is `FloatingAssistantWidget` able to create real forms on the landing page?** It calls `api.generateFormFromPrompt()` (`POST /api/forms/generate`) and links directly to `/builder/{form.id}`.
4. **How is CORS handled safely between Vercel frontend and backend?** `CORSMiddleware` in `backend/main.py` allows `localhost:3000/3001` plus `allow_origin_regex=r"https://.*\.vercel\.app"`.
5. **What happens on Vercel's read-only filesystem?** `database.py` and `main.py` detect `os.environ.get("VERCEL")` and store `typeform_clone.db` and `uploads/` in `/tmp`.

### Database Design
6. **Why store `questions` and `answers` as JSON inside SQLite?** Question schemas vary widely (nested Contact Info groups, choice options, logic rules); JSON avoids sparse EAV tables while `forms`/`responses`/`form_events` remain relational.
7. **How is referential integrity enforced in SQLite?** `get_connection()` executes `PRAGMA foreign_keys = ON;`, and `responses` / `form_events` declare `FOREIGN KEY (form_id) REFERENCES forms(id) ON DELETE CASCADE`.
8. **How are duplicate public links prevented?** `forms.slug` has a `UNIQUE` constraint and `create_form` / `duplicate_form` append a random 4-char hex suffix.
9. **What indexes exist and why?** `idx_responses_form_id` and `idx_form_events_form_id` speed up `COUNT(r.id)` in `list_forms` and analytics queries in `get_form_responses`.
10. **How does database seeding stay idempotent?** `seed_if_empty` checks `SELECT COUNT(*) FROM forms` and `ensure_contact_sales_form` uses `INSERT OR IGNORE`.
11. **How are partial responses distinguished from completed submissions?** `responses.is_partial` (`0` or `1`) + `session_id`; submitting a completed response deletes any prior `is_partial = 1` row for that `session_id`.
12. **What happens to responses when a form is unpublished?** `status` reverts to `'draft'`, `GET/POST /api/public/forms/{slug}` return `404`, while existing `responses` remain intact for `/results/[id]`.

### Form Builder & State Management
13. **How does drag-and-drop reordering work?** `@dnd-kit` moves items in `form.questions` via `arrayMove` and triggers `scheduleAutosave`.
14. **How do you prevent stale closures during debounced autosave?** `latestFormRef.current` holds the latest form snapshot read inside the `setTimeout` callback.
15. **How do you prevent out-of-order `PUT` responses from corrupting UI state?** `saveSeqRef` increments on every request; `finally` and `catch` only mutate `saving`/`savedAt`/`error` if `seq === saveSeqRef.current`.
16. **How does Undo work in the builder?** `pastFormsRef` stores up to 30 prior snapshots before each edit; `handleUndo` pops the last snapshot and passes `skipHistory = true` to `scheduleAutosave`.
17. **What happens if the user clicks Publish while autosave is debouncing?** `handlePublishToggle` clears `saveTimerRef.current`, increments `saveSeqRef`, and sends `latest` + `status: "published"` in one `PUT`.
18. **How are nested Contact Info groups structured?** A parent `QuestionItem` holds `children: QuestionItem[]`; both builder canvas and `submit_response` iterate `children` when present.
19. **How does `duplicate_form` avoid shared ID collisions?** `duplicate_form` generates new `q-{uuid}` IDs for every question/child and remaps `alwaysGoTo` and `logicRules[].targetId`.
20. **How is the 3-panel builder layout kept responsive?** `builder/[id]/page.tsx` uses fixed `230px` sidebars on desktop and collapsible/scrollable panels.

### Respondent Flow & Validation
21. **How is public form access kept unauthenticated?** `/f/[slug]` calls `/api/public/forms/{slug}`, which checks `status == 'published'` without requiring a creator session.
22. **How do you ensure server validation cannot be bypassed?** `submit_response` re-validates required fields, `maxLength`, email regex, phone digits, website URL, `number`/`rating` numeric bounds (`scaleMin`..`scaleMax`), `yes_no` values, and `multiple_choice` options.
23. **Why does `submit_response` call `get_reachable_question_ids`?** If a logic jump skips a required question, the server only enforces `required` on questions reachable given the submitted answers.
24. **How does `Enter` keyboard navigation avoid breaking `long_text`?** `f/[slug]/page.tsx` skips advancing on `Enter` when the active element is a `TEXTAREA` (allowing multiline answers) or `Shift+Enter`.
25. **How are previously entered answers preserved when navigating back?** Answers live in a `Record<string, string>` keyed by `question.id` rather than ephemeral input state.
26. **How does `/f/contact-sales` work without mock data?** `database.py` seeds `form-contact-sales` (`slug: "contact-sales"`), and `ContactSalesFlow` submits to `POST /api/public/forms/contact-sales/responses`.
27. **How are scores calculated for quizzes?** `submit_response` evaluates `q.calculations` against submitted answers and stores `__score` inside `responses.answers`.
28. **How are contacts auto-synced on submission?** When a submitted question has `type == "email"` or `contactProperty == "email"`, `submit_response` inserts a row into `contacts`.

### Results, Analytics, Security & MCP
29. **How is CSV formula injection prevented?** `safe_csv_cell` in `export_responses_csv` prefixes `'` to any cell beginning with `=`, `+`, `-`, `@`, `\t`, or `\r`.
30. **How are `completionRate` and `avgDurationSec` computed?** `completionRate = completedCount / max(len(view_sessions), completedCount) * 100`; `avgDurationSec` averages `duration_ms` across `complete` events.
31. **How are SQL injection attacks prevented?** Every `sqlite3` query uses `?` placeholders; zero string interpolation of user input into SQL.
32. **How are file uploads secured?** `upload_public_file` checks `<= 10MB`, sanitizes filenames (`Path(file.filename).name`), prefixes a UUID, and stores under `UPLOADS_DIR`.
33. **How does `/api/mcp` work?** `POST /api/mcp` implements JSON-RPC 2.0 (`initialize`, `tools/list`, `tools/call`) executing `list_forms`, `create_form`, `generate_form`, `get_form_responses`, `list_contacts`, and `create_contact` against SQLite.
34. **What are the simulated/mocked features?** Template-based `Formfield AI` (`/api/forms/generate`), local demo auth (`/signup`), voice dictation fallback, and workspace showcase tabs (`Automations`, `Pages`, `Research Flow`).

### Live-Coding Modification Scenarios
35. **How would you add a new `url` validation rule on the backend?** Add a `qtype == "url"` or `qvar == "website"` regex check inside `validate_single_question` in `backend/main.py` and add a matching test in `test_api.py`.
36. **How would you add a new question type end-to-end?** Add it to `QuestionType` in `frontend/src/lib/api.ts`, `QuestionItem.type` in `backend/main.py`, `FormElementsModal.tsx`, `CentralCanvas.tsx`, `RightSettingsPanel.tsx`, and `f/[slug]/page.tsx`.
37. **How would you prevent duplicate submissions on double-click?** Disable the Submit button while `submitting === true` (already implemented) and optionally deduplicate by `session_id` on the backend.
38. **How would you paginate `GET /api/forms/{id}/responses`?** Add `limit: int = 50, offset: int = 0` query params and `LIMIT ? OFFSET ?` in `get_form_responses`.
39. **How would you persist SQLite across Vercel deployments?** Swap `DB_PATH` to a managed Postgres/LibSQL/Turso client or host `backend/` on a persistent-volume service (Render Disk).
40. **How would you add creator authentication to `/api/forms`?** Issue an HTTP-only signed session cookie or JWT on login and validate it via a FastAPI `Depends(get_current_user)` dependency on creator routes while keeping `/api/public/*` open.
