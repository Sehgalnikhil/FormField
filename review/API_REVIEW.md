# API Review

## Endpoint Inventory (`backend/main.py`)
| Method | Path | Purpose | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/` , `/api/health` | Health check | `200` |
| `GET` | `/api/forms` | List forms with completed response counts | `200` |
| `POST` | `/api/forms` | Create draft form | `201` |
| `POST` | `/api/forms/generate` | Deterministic template form scaffolding | `201`, `400` |
| `GET` | `/api/forms/{id}` | Retrieve form by ID | `200`, `404` |
| `PUT` | `/api/forms/{id}` | Update title, description, theme, status, questions | `200`, `404` |
| `POST` | `/api/forms/{id}/publish` | Publish form | `200`, `404` |
| `POST` | `/api/forms/{id}/duplicate` | Clone form as draft with remapped question IDs | `201`, `404` |
| `DELETE` | `/api/forms/{id}` | Delete form (cascades responses & events) | `200`, `404` |
| `GET` | `/api/public/forms/{slug}` | Public published form fetch | `200`, `404` |
| `POST` | `/api/public/forms/{slug}/responses` | Server-validated response submission | `201`, `404`, `422` |
| `POST` | `/api/public/forms/{slug}/partial` | Save/update partial response by `sessionId` | `201`, `404` |
| `POST` | `/api/public/forms/{slug}/events` | Record view/step/complete analytics event | `201`, `404` |
| `POST` | `/api/public/forms/{slug}/upload` | Public file upload (`<= 10MB`) | `200`, `400`, `404` |
| `GET` | `/api/forms/{id}/responses` | Responses + funnel analytics | `200`, `404` |
| `GET` | `/api/forms/{id}/responses.csv` | Formula-safe CSV export | `200`, `404` |
| `GET/POST/DELETE` | `/api/contacts` | Contacts CRUD | `200`, `201`, `404`, `422` |
| `GET/POST` | `/api/mcp` | MCP server manifest & JSON-RPC 2.0 tool calls | `200` |

## Security & Contract Notes
- All SQLite queries use `?` parameter binding.
- Creator endpoints are unauthenticated in this assignment scope (simplified creator auth via local demo session).
