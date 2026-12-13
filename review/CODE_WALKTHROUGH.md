# Beginner-Friendly Code Walkthrough

1. **Database Initialization (`backend/database.py`):**
   - `get_connection()` checks `TURSO_DATABASE_URL`: if set, it opens `LibSQLConnection` (Turso Hrana v2 HTTP); otherwise it opens local `sqlite3.connect(DB_PATH)` with `PRAGMA foreign_keys = ON;`.
   - `_init_schema(conn)` creates all 10 tables and 5 indexes idempotently, then calls `seed_if_empty(conn)` and `ensure_contact_sales_form(conn)`.
2. **Backend API (`backend/main.py`):**
   - `create_form`, `update_form`, `publish_form`, `duplicate_form`, and `delete_form` manage creator CRUD. `publish_form` also writes a snapshot to `form_versions`.
   - `submit_response` evaluates `get_reachable_question_ids(questions, answers)` so skipped conditional branches aren't marked required, validates every reachable answer server-side, computes quiz/lead scores, deletes any prior partial response for that `sessionId`, syncs contacts (when `theme.syncToContacts` is true), and triggers matching active `automations`.
3. **4-Pane Builder (`frontend/src/app/builder/[id]/page.tsx`):**
   - Leftmost `BuilderCopilotSidebar` sends natural-language commands to `/api/ai/copilot`.
   - `LeftPagesPanel` manages drag-and-drop question ordering (`@dnd-kit`), nested Contact Info children, mode switching, and Welcome/Ending selection.
   - `CentralCanvas` renders the live editable question in Universal, Classic, or Card layout.
   - `RightSettingsPanel` switches between `Question` settings and `Form & Endings` settings.
   - `scheduleAutosave()` + `flushSave()` serialize saves so older API responses never overwrite newer edits.
4. **Public Respondent Flow (`frontend/src/app/f/[slug]/page.tsx`):**
   - Loads `GET /api/public/forms/{slug}` without auth, tracks `view`/`step`/`partial`/`complete` events, validates each question client-side before advancing (`Enter` or click), evaluates `logicRules`/`alwaysGoTo`/`hideRules`, and submits to `POST /api/public/forms/{slug}/responses`.
