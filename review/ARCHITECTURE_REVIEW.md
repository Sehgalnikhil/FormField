# Architecture Review

## System Overview
- **Frontend (`frontend/`)**: Next.js 16.5.1 App Router with TypeScript, Tailwind CSS v4, Framer Motion, and `@dnd-kit`.
  - Typed REST client in `frontend/src/lib/api.ts` using `NEXT_PUBLIC_API_URL` (default `http://127.0.0.1:8008`).
  - Local creator session state in `frontend/src/lib/auth.ts` (`localStorage`).
- **Backend (`backend/`)**: Python FastAPI (`main.py`) + `sqlite3` (`database.py`) with Pydantic request validation, CORS middleware (`localhost` + `*.vercel.app`), file uploads (`uploads/` or `/tmp/uploads` on Vercel), and JSON-RPC 2.0 MCP endpoint (`/api/mcp`).

## Data Flows
1. **Creator Builder Flow**:
   - Workspace (`/workspace`) loads `GET /api/forms` → user opens `/builder/[id]` → `GET /api/forms/{id}` → edits update `latestFormRef` + debounced `scheduleAutosave` (450ms, guarded by `saveSeqRef`) → `PUT /api/forms/{id}` persists JSON `questions` and `theme` to SQLite → `Publish` sets `status='published'` and exposes `/f/{slug}`.
2. **Public Respondent Flow**:
   - Respondent opens `/f/{slug}` (no auth) → `GET /api/public/forms/{slug}` (404 if draft) → client tracks view/step events via `POST /api/public/forms/{slug}/events` and evaluates `logicRules` → `POST /api/public/forms/{slug}/responses` re-validates reachable questions server-side, computes optional `__score`, stores response in `responses`, and auto-syncs email contacts to `contacts`.
3. **Analytics & Results Flow**:
   - Creator opens `/results/[id]` → `GET /api/forms/{id}/responses` joins `responses` and `form_events` to compute `totalViews`, `completedCount`, `completionRate`, `avgDurationSec`, `partialCount`, and `viewsByQuestion`; `GET /api/forms/{id}/responses.csv` streams formula-safe CSV.
