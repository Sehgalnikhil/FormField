# Backend Code Review (`backend/`)

## Modules
- `backend/main.py`: FastAPI REST API, Pydantic v2 models, CORS, validation, analytics, CSV export, MCP JSON-RPC endpoint, Automations, Pages, Invites, Versions.
- `backend/database.py`: Schema initialization (`10` tables, `5` indexes), idempotent seeding (`seed_if_empty`, `ensure_contact_sales_form`), native `sqlite3` (dev) / `LibSQLConnection` (prod) switcher.
- `backend/libsql_adapter.py`: Zero-dependency Turso Hrana v2 HTTP pipeline client (`PRAGMA foreign_keys = ON`, typed args, `LibSQLRow`, transaction depth tracking).
- `backend/storage.py`: Signed Cloudinary REST upload/authenticated-download adapter + local disk dev fallback + extension/size validation.
- `backend/ai_engine.py`: LLM-backed (Groq/OpenAI/Gemini when env keys set) + smart structured fallback for form generation, workspace chat, and builder copilot.
- **Technical Debt Note:** `backend/main.py` (~2,360 lines) can be split into FastAPI `APIRouter` modules (`routers/forms.py`, `routers/public.py`, etc.) post-submission without changing contracts.
