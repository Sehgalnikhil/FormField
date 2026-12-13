# Formfield — Full-Stack Form Builder (Independent Educational Clone)

Formfield is a full-stack, Typeform-inspired form builder and conversational respondent platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **dnd-kit**, **Python FastAPI**, and **SQLite**.

> **Disclaimer:** Formfield is an independent educational clone created for technical evaluation. It uses Formfield branding and local demo data rather than official Typeform services or credentials.

---

## Architecture Overview

```text
arc/
├── backend/                  # FastAPI + SQLite REST API
│   ├── database.py           # SQLite schema (forms, responses, contacts) + seed data
│   ├── main.py               # CRUD, publishing, validation, responses, contacts endpoints
│   ├── test_api.py           # Backend integration test suite (unittest)
│   └── requirements.txt
└── frontend/                 # Next.js 16 App Router + TypeScript
    ├── src/app/
    │   ├── page.tsx          # Public landing page
    │   ├── signup/           # Split-screen demo authentication
    │   ├── workspace/        # Workspace dashboard (Forms, Contacts, Automations, Insights, Pages, Research Flow)
    │   ├── builder/[id]/     # 3-panel form builder (Pages, Canvas, Settings, Workflow Logic, Connect)
    │   ├── f/[slug]/         # Conversational public respondent view
    │   └── results/[id]/     # Form analytics, question breakdown, and CSV export
    └── src/components/
```

---

## Key Features

- **Landing Page (`/`)**: Multi-section Typeform-inspired showcase with animated product demonstrations, interactive carousels, customer stories, integrations marquee, FAQ accordion, floating assistant demo widget, and cookie preferences.
- **Demo Authentication (`/signup`)**: Split-screen layout with animated product carousel, language selector, and local demo session flow.
- **Workspace Dashboard (`/workspace`)**:
  - **Forms**: Create from scratch or templates, search, sort, list/grid views, duplicate, rename, publish/unpublish, copy public link, delete, and collapsible Formfield AI template generator.
  - **Contacts**: SQLite-backed contact list with manual creation, CSV import, search, and filtering.
  - **Automations, Insights, Pages, Research Flow**: Workspace views integrated with live form and response data.
- **Form Builder (`/builder/[id]`)**:
  - Three-panel editor with drag-and-drop question reordering (`dnd-kit`), Welcome & Ending screens, inline editing, and debounced autosave.
  - 8 question types (`short_text`, `long_text`, `multiple_choice`, `email`, `number`, `rating`, `yes_no`, `date`) with required validation and multiple-choice options (`multipleSelection`, `randomize`, `otherOption`, `noneOption`).
  - **Design Customization**: Background, text, accent, and button colors persisted to SQLite.
  - **Workflow & Conditional Logic**: Branching rules (`If answer is X → jump to Question Y or Ending Screen A`).
  - **Interactive Preview, Accessibility Audit, Language Selector, Comments, and Connect/Embed**.
- **Public Respondent Experience (`/f/[slug]`)**: One-question-at-a-time conversational UI with progress bar, keyboard navigation (`Enter`), client & server-side validation, and conditional branching.
- **Results & Analytics (`/results/[id]`)**: Real-time response counts, per-question answer breakdown, individual submission table, and **CSV export**.

---

## Setup & Installation

### 1. Backend (FastAPI + SQLite)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8008
```

SQLite (`backend/typeform_clone.db`) initializes automatically on startup and seeds sample published forms and responses if empty.

### 2. Frontend (Next.js)

Copy `.env.example` to `.env.local` inside `frontend/` if using a custom backend URL:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

For production:

```bash
npm run build
npm run start -- -p 3000
```

### 3. Persistent-Volume Deployment (Render)

For durable cloud SQLite and uploaded media persistence across restarts, deploy `backend/` using the included `render.yaml` (mounts a 1 GB persistent disk at `/data` with `FORMFIELD_DB_PATH=/data/typeform_clone.db` and `FORMFIELD_UPLOADS_DIR=/data/uploads`), then set `NEXT_PUBLIC_API_URL` on the Vercel `frontend` project to your Render service URL.

---

## Environment Variables

See `frontend/.env.example`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8008
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/forms` | List all forms with response counts |
| `POST` | `/api/forms` | Create a new form |
| `POST` | `/api/forms/generate` | Scaffold a form from a local prompt template |
| `GET` | `/api/forms/{id}` | Get form details |
| `PUT` | `/api/forms/{id}` | Update form title, theme, status, or questions |
| `POST` | `/api/forms/{id}/publish` | Publish a form |
| `POST` | `/api/forms/{id}/duplicate` | Duplicate a form as a draft |
| `DELETE` | `/api/forms/{id}` | Delete a form and its responses |
| `GET` | `/api/public/forms/{slug}` | Fetch a published form for respondents (`404` if draft) |
| `POST` | `/api/public/forms/{slug}/responses` | Validate and store a respondent submission |
| `GET` | `/api/forms/{id}/responses` | Retrieve form responses and analytics |
| `GET` | `/api/contacts` | List contacts from SQLite |
| `POST` | `/api/contacts` | Create a contact in SQLite |
| `DELETE` | `/api/contacts/{id}` | Delete a contact |
| `GET` | `/api/mcp` | MCP server metadata and tool manifest |
| `POST` | `/api/mcp` | JSON-RPC 2.0 MCP endpoint (`initialize`, `tools/list`, `tools/call`) |

---

## Database Schema

SQLite (`backend/typeform_clone.db`) uses four relational tables defined in `backend/database.py` with `PRAGMA foreign_keys = ON`:

1. **`forms`**
   - `id` (`TEXT PRIMARY KEY`), `title` (`TEXT NOT NULL`), `description` (`TEXT NOT NULL DEFAULT ''`)
   - `slug` (`TEXT NOT NULL UNIQUE`), `status` (`TEXT NOT NULL DEFAULT 'draft'`)
   - `theme` (`TEXT NOT NULL`, JSON object for colors, fonts, welcome/ending screens, and webhook URL)
   - `questions` (`TEXT NOT NULL`, JSON array of question objects, options, validation, and branching rules)
   - `created_at` (`TEXT NOT NULL`), `updated_at` (`TEXT NOT NULL`)
2. **`responses`**
   - `id` (`TEXT PRIMARY KEY`), `form_id` (`TEXT NOT NULL`, `FOREIGN KEY -> forms(id) ON DELETE CASCADE`)
   - `answers` (`TEXT NOT NULL`, JSON map of `question_id -> answer` and optional `__score`)
   - `submitted_at` (`TEXT NOT NULL`), `is_partial` (`INTEGER NOT NULL DEFAULT 0`), `session_id` (`TEXT NOT NULL DEFAULT ''`)
3. **`contacts`**
   - `id` (`TEXT PRIMARY KEY`), `name` (`TEXT NOT NULL`), `email` (`TEXT NOT NULL`)
   - `source` (`TEXT NOT NULL DEFAULT 'manual'`), `list_name` (`TEXT NOT NULL DEFAULT 'All contacts'`), `created_at` (`TEXT NOT NULL`)
4. **`form_events`**
   - `id` (`TEXT PRIMARY KEY`), `form_id` (`TEXT NOT NULL`, `FOREIGN KEY -> forms(id) ON DELETE CASCADE`)
   - `session_id` (`TEXT NOT NULL`), `event_type` (`TEXT NOT NULL`), `question_id` (`TEXT NOT NULL DEFAULT ''`)
   - `duration_ms` (`INTEGER NOT NULL DEFAULT 0`), `created_at` (`TEXT NOT NULL`)

---

## Assumptions Made

- **Single-tenant local creator session**: Authentication uses a lightweight local demo session (`localStorage`) so evaluators can test the full creator and respondent flows without external OAuth setup; public forms (`/f/[slug]`) require no login.
- **SQLite persistence**: Chosen for zero-config local evaluation; `questions`, `theme`, and `answers` are stored as structured JSON columns inside `forms` and `responses` to support flexible, schema-evolving question types and logic jumps.
- **Local AI & integrations**: Prompt-to-form scaffolding and MCP tool calls execute deterministically against local FastAPI + SQLite without requiring paid external LLM keys.

---

## Testing

### Backend Tests
With FastAPI running on `127.0.0.1:8008`:

```bash
cd backend
.venv/bin/python -m unittest test_api.py -v
```

### Frontend Lint & Production Build

```bash
cd frontend
npm run lint
npm run build
```

---

## Simulated Features Disclosure

To keep the project self-contained without requiring external API keys or third-party OAuth credentials:
- **Formfield AI** uses local template-based prompt scaffolding rather than a live LLM API.
- **Google / Microsoft Sign-Up** buttons create a local demo session without collecting third-party credentials.
- **Automations**, **Pages**, **Research Flow**, and **Integrations** provide local interactive UI simulations connected to your workspace forms where applicable.

For a backend with a persistent disk, set `FORMFIELD_DB_PATH` to a database file under an existing mounted directory and `FORMFIELD_UPLOADS_DIR` to a directory on that volume. The serverless defaults use temporary storage. The [submission review](review/FINAL_SUBMISSION_REPORT.md) records the deployment verification status.
