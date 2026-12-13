# FormField API Design

Base URL:
- Local development: `http://127.0.0.1:8008`
- Production (Render): `https://formfield-1-v290.onrender.com`

All endpoints validate inputs via Pydantic v2 models and return consistent JSON errors (`400`, `404`, `409`, `410`, `413`, `422`, `503`).

## Endpoints Inventory

| Method | Route | Purpose | Validation / Error Cases |
|---|---|---|---|
| `GET` | `/api/health` | DB connectivity & storage mode | `200` (`database`, `storage`), `503` on missing prod config |
| `GET` / `POST` | `/api/forms` | List forms / Create form | `201` on create, `422` invalid payload |
| `POST` | `/api/forms/generate` | Rule-based AI form generation | `400` empty prompt, `201` created form |
| `GET` / `PUT` / `DELETE` | `/api/forms/{id}` | Retrieve / Update / Delete form | `404` missing, `409` duplicate slug |
| `POST` | `/api/forms/{id}/publish` | Publish form & save version snapshot | `404` missing |
| `POST` | `/api/forms/{id}/duplicate` | Clone form + remap question & logic IDs | `201` new draft form |
| `GET` / `POST` | `/api/forms/{id}/versions`, `/restore` | List, snapshot, restore versions | `404` missing |
| `GET` | `/api/public/forms/{slug}` | Public respondent form (no auth) | `404` draft/missing, `410` closed/maxed |
| `POST` | `/api/public/forms/{slug}/responses` | Submit response + server validation + sync | `422` validation, `410` closed, `201` saved |
| `POST` | `/api/public/forms/{slug}/partial` | Upsert partial response | `404` draft, `410` closed |
| `POST` | `/api/public/forms/{slug}/events` | Record view / step / partial / complete events | `404` missing form |
| `POST` | `/api/public/forms/{slug}/upload` | Private respondent file upload (10 MB max) | `400` blocked ext, `413` >10 MB |
| `GET` | `/api/uploads/{form_id}/{filename}` | Serve local or signed Cloudinary upload | `404` missing |
| `GET` | `/api/forms/{id}/responses`, `.csv` | Results, analytics, formula-safe CSV export | `404` missing |
| `GET` | `/api/analytics/workspace` | Batched workspace analytics across all forms | `200` (`metricsByForm`) |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/contacts`, `/export.csv` | Contacts CRUD + dedupe + CSV | `409` duplicate email, `422` invalid email |
| `GET` / `POST` / `PUT` / `POST /run` / `DELETE` | `/api/automations` | Automations CRUD & execution | `404` missing |
| `GET` / `POST` / `PUT` / `DELETE` / `GET /public` | `/api/pages` | Landing Pages CRUD & public `/p/[slug]` | `409` duplicate slug, `404` draft |
| `GET` / `POST` / `DELETE` | `/api/workspace/invites` | Team invitations | `409` duplicate invite, `422` invalid email |
| `POST` | `/api/ai/chat`, `/api/ai/copilot` | AI workspace chat & live builder edits | `400` empty input |
| `GET` / `POST` | `/api/mcp` | Model Context Protocol JSON-RPC 2.0 | Standard JSON-RPC errors |
