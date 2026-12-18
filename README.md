# FormField — Full-Stack Form Builder

**FormField** is a full-stack, Typeform-inspired form builder, conversational respondent platform, and workspace analytics suite built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **dnd-kit**, **Python FastAPI**, and **SQLite** (with zero-cost **Turso libSQL** + **Cloudinary** production persistence).

- **Live Frontend (Vercel):** https://formfield-swart.vercel.app
- **Live Backend API (Render):** https://formfield-1-v290.onrender.com/docs
- **Documentation & Screenshots:** [`docs/README.md`](./docs/README.md)

---

## Architecture Overview

```text
arc/
├── backend/                     # Modular FastAPI + SQLite / Turso libSQL API
│   ├── main.py                  # FastAPI entrypoint, GZip & timing middleware, CORS, lifespan
│   ├── schemas.py               # Pydantic v2 request/response models
│   ├── database.py              # 10-table SQLite schema, migrations & idempotent seeding
│   ├── libsql_adapter.py        # Zero-dependency Turso Hrana v2 HTTP adapter for production
│   ├── storage.py               # Local disk (dev) & Cloudinary authenticated storage (prod)
│   ├── ai_engine.py             # LLM-backed (Groq/OpenAI/Gemini when configured) + smart local fallback
│   ├── routers/
│   │   ├── forms.py             # Forms CRUD, publish, version history, duplicate, analytics & CSV
│   │   ├── public.py            # Public respondent flow, events, partial save & file uploads
│   │   ├── contacts.py          # Contacts CRM CRUD & CSV export
│   │   ├── automations.py       # Trigger-based automations & execution logs
│   │   ├── pages.py             # Landing Pages Studio CRUD & /p/[slug] public pages
│   │   └── workspace.py         # Media gallery, AI chat/copilot, invites & MCP JSON-RPC 2.0
│   ├── services/helpers.py      # Validation, branching reachability, automation & row mappers
│   ├── test_api.py              # Backend API integration tests (unittest)
│   ├── test_adapters.py         # Turso libSQL & Cloudinary adapter tests
│   └── requirements.txt
├── frontend/                    # Next.js 16 App Router + TypeScript
│   └── src/app/
│       ├── page.tsx             # Typeform-inspired landing page + backend warmup
│       ├── signup/              # Split-screen local demo authentication
│       ├── workspace/           # Forms, Contacts, Automations, Insights, Pages, Research Flow
│       ├── builder/[id]/        # 3-panel visual builder (Pages, Canvas, Settings, Workflow, Connect)
│       ├── f/[slug]/            # Full-screen 1-question-at-a-time public respondent flow
│       ├── p/[slug]/            # Published custom landing pages with embedded forms
│       ├── results/[id]/        # 4-tab Results suite (Performance, Summary, Responses, Individual)
│       └── mcp/                 # Model Context Protocol (MCP) info & tool explorer
├── docs/                        # API, DB, Design System, Testing & 10 live screenshots
└── supabase/                    # PostgreSQL/Supabase schema mirror & seed SQL
```

---

## Key Features

- **Landing Page (`/`)**: Typeform-style showcase with animated product previews, customer stories carousel, integrations marquee, FAQ accordion, floating AI widget, and background `/api/health` backend warmup.
- **Workspace Dashboard (`/workspace`)**:
  - **Forms**: Create blank or from templates, search, sort, list/grid views, duplicate (with remapped question & logic IDs), rename, publish/unpublish, delete, and **Formfield AI** sidebar.
  - **Contacts CRM**: SQLite-backed directory with auto-sync from form submissions (`syncToContacts`), list filtering, and CSV export.
  - **Automations**: Live trigger-to-action rules (`form_submission`, `contact_created`, outbound webhooks) with persisted run logs.
  - **Insights**: Separate **Workspace overview** (KPIs, question-type mix, top form) and **Form performance** (sortable conversion table + interactive drop-off funnel) powered by batched `GET /api/analytics/workspace` + `sessionStorage` SWR caching.
  - **Pages Studio (`/p/[slug]`)**: Create and publish branded landing pages embedding any form.
  - **Dark Mode**: Persistent across `/workspace`, `/builder/[id]`, and `/results/[id]` (`html.dark` + `localStorage`) while keeping `[data-form-canvas="true"]` isolated for custom form themes.
- **3-Panel Form Builder (`/builder/[id]`)**:
  - Drag-and-drop question reordering (`@dnd-kit`), nested Contact Info / Address groups, Welcome & Ending screens, serialized debounced autosave, **Version History** (auto-snapshot on publish + 1-click restore), **Accessibility Audit**, **Language Selector**, **Design Drawer**, **Workflow & Logic**, **Share & Embed**, and animated toast notifications.
  - Supports all 8 mandatory question types (`short_text`, `long_text`, `multiple_choice`, `dropdown`, `email`, `number`, `yes_no`, `rating`) plus extended elements including **File Upload** (`.csv`, `.pdf`, `.doc`, `.docx`, `.txt`, `.xlsx`, images up to 10 MB).
- **Public Respondent Flow (`/f/[slug]`)**:
  - No login required. Full-screen one-question-at-a-time UX with keyboard navigation (`Enter`, `↑`/`↓`, `W`/`S`, `A`–`Z` choice keys), `@q1` answer recall, multi-language UI, client + server validation, conditional branching, drag-and-drop file upload with toast feedback, and **automatic half-filled (partial) response capture** on typing, step advance, and tab exit (`keepalive`).
- **Results & Analytics (`/results/[id]`)**:
  - Typeform-style 4-tab layout with live 4s sync indicator:
    1. **Form performance**: Views, starts, submissions, completion rate, fastest–slowest completion times, 7-day activity chart, and question drop-off funnel.
    2. **Response summary**: Question-by-question answer breakdown with optional inclusion of half-filled responses.
    3. **Responses**: Searchable, filterable submissions table (`All`, `Completed`, `Half-filled`, date range) with completion progress bars and time taken.
    4. **Individual responses**: Dedicated split-pane inspector showing every question (`Q1..Qn`) and answer (or `Not answered`) for any completed or half-filled submission, plus session metadata and formula-safe **CSV export**.

---

## Setup & Installation (Run Backend First, Then Frontend)

### 1. Backend (FastAPI + SQLite)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8008 --reload
```

SQLite (`backend/typeform_clone.db`) initializes automatically on startup and seeds sample published forms (including Technical Interview, System Design, University Surveys, FitCo Lead Gen, and Contact Sales) and responses idempotently.

### 2. Frontend (Next.js)

```bash
cd frontend
cp .env.example .env.local   # optional: defaults to http://127.0.0.1:8008
npm install
npm run dev
```

Open `http://localhost:3000` (API docs at `http://127.0.0.1:8008/docs`).

For a local production build:
```bash
cd frontend && npm run build && npm run start -- -p 3000
```

### 3. Zero-Cost Persistent Production Deployment (Render Free + Turso + Cloudinary)

- **Local development**: Native SQLite (`backend/typeform_clone.db`) + local disk uploads (`backend/uploads/`).
- **Production (Render Free)**: SQLite-compatible **Turso libSQL** (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`) + **Cloudinary Free** (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) with `FORMFIELD_REQUIRE_PERSISTENT_DB=true` and `FORMFIELD_REQUIRE_PERSISTENT_STORAGE=true`.

See [`render.yaml`](./render.yaml) and [`docs/DATABASE_DESIGN.md`](./docs/DATABASE_DESIGN.md) for full details.

---

## API Endpoints

Full endpoint inventory in [`docs/API_DESIGN.md`](./docs/API_DESIGN.md). Core routes:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Database & storage mode health check |
| `GET` / `POST` | `/api/forms` | List forms / Create form |
| `POST` | `/api/forms/generate` | Generate a multi-question form from a prompt |
| `GET` / `PUT` / `DELETE` | `/api/forms/{id}` | Retrieve, update, or delete form |
| `POST` | `/api/forms/{id}/publish`, `/duplicate` | Publish form (creates version) / Clone with remapped IDs |
| `GET` / `POST` | `/api/forms/{id}/versions`, `/restore` | List, snapshot, and restore form versions |
| `GET` | `/api/public/forms/{slug}` | Fetch published form for respondents (`404` if draft) |
| `POST` | `/api/public/forms/{slug}/partial`, `/responses` | Save half-filled partial response / Validate & submit response |
| `POST` / `GET` | `/api/public/forms/{slug}/upload`, `/api/uploads/{form_id}/{filename}` | Upload & download `.csv`, `.pdf`, `.doc`, `.docx`, images (10 MB max) |
| `GET` | `/api/forms/{id}/responses`, `.csv` | Detailed results, session analytics & formula-safe CSV export |
| `GET` | `/api/analytics/workspace` | Batched workspace analytics across all forms |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/contacts`, `/automations`, `/pages`, `/workspace/invites` | Workspace CRM, Automations, Pages & Invites |
| `GET` / `POST` | `/api/mcp` | Model Context Protocol (MCP) JSON-RPC 2.0 server |

---

## Database Schema

SQLite (`backend/typeform_clone.db`) uses **10 relational tables** with `PRAGMA foreign_keys = ON` (see [`docs/DATABASE_DESIGN.md`](./docs/DATABASE_DESIGN.md) and [`supabase/migrations/202612130001_initial_schema.sql`](./supabase/migrations/202612130001_initial_schema.sql)):

`forms`, `responses`, `contacts`, `form_events`, `uploads`, `automations`, `automation_logs`, `pages`, `workspace_invites`, and `form_versions`.

---

## Testing

```bash
# Backend integration & adapter tests (8 tests)
cd backend && .venv/bin/python -m unittest discover -s . -p "test_*.py" -v

# Frontend lint, TypeScript check & production build
cd frontend && npm run lint && npx tsc --noEmit && npm run build
```

---

## Assumptions & Simulated Features Disclosure

- **Simplified Creator Auth**: `/signup` uses a local demo session (`localStorage`) so evaluators can test all creator flows without OAuth setup; public forms (`/f/[slug]`) and pages (`/p/[slug]`) require no login.
- **Zero-Key AI Fallback**: `ai_engine.py` supports `GROQ_API_KEY`, `OPENAI_API_KEY`, or `GEMINI_API_KEY` when configured, and falls back deterministically to smart local templates when no API key is set.
- **Permitted Placeholders**: Third-party CRM integration cards (HubSpot/Salesforce), simulated email/SMS automation logs, and Payment element previews are local UI demonstrations.
