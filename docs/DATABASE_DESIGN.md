# Database Design (SQLite & Turso libSQL)

## Architecture Overview (10 Tables)

Verified via `sqlite3` introspection (`PRAGMA integrity_check` = `ok`, `PRAGMA foreign_key_check` = `[]`):

1. **`forms`**: `id (PK)`, `title`, `description`, `slug (UNIQUE)`, `theme (JSON)`, `status`, `questions (JSON)`, `created_at`, `updated_at`
2. **`responses`**: `id (PK)`, `form_id (FK -> forms.id ON DELETE CASCADE)`, `answers (JSON)`, `submitted_at`, `is_partial`, `session_id` — indexed by `idx_responses_form_id(form_id)`
3. **`contacts`**: `id (PK)`, `name`, `email`, `source`, `list_name`, `created_at`
4. **`form_events`**: `id (PK)`, `form_id (FK -> forms.id ON DELETE CASCADE)`, `session_id`, `event_type`, `question_id`, `duration_ms`, `created_at` — indexed by `idx_form_events_form_id(form_id)`
5. **`uploads`**: `id (PK)`, `scope`, `form_id`, `stored_name`, `original_name`, `content_type`, `size_bytes`, `storage_provider`, `remote_public_id`, `remote_resource_type`, `remote_url`, `created_at` — indexed by `idx_uploads_scope_form_name(scope, form_id, stored_name)`
6. **`automations`**: `id (PK)`, `name`, `trigger_type`, `form_id`, `action_type`, `config (JSON)`, `active`, `runs`, `last_run_at`, `created_at`
7. **`automation_logs`**: `id (PK)`, `automation_id (FK -> automations.id ON DELETE CASCADE)`, `status`, `summary`, `created_at` — indexed by `idx_automation_logs_auto_id(automation_id)`
8. **`pages`**: `id (PK)`, `title`, `slug (UNIQUE)`, `headline`, `subheadline`, `cta_label`, `embedded_form_id`, `theme_preset`, `hero_layout`, `accent_color`, `bg_color`, `highlights (JSON)`, `status`, `views`, `created_at`, `updated_at`
9. **`workspace_invites`**: `id (PK)`, `workspace_name`, `email`, `role`, `status`, `token (UNIQUE)`, `created_at`
10. **`form_versions`**: `id (PK)`, `form_id (FK -> forms.id ON DELETE CASCADE)`, `version_num`, `label`, `title`, `description`, `theme (JSON)`, `questions (JSON)`, `created_at` — indexed by `idx_form_versions_form_id(form_id)`

## ER Diagram

```mermaid
erDiagram
    FORMS ||--o{ RESPONSES : "has"
    FORMS ||--o{ FORM_EVENTS : "tracks"
    FORMS ||--o{ FORM_VERSIONS : "snapshots"
    AUTOMATIONS ||--o{ AUTOMATION_LOGS : "records"

    FORMS {
        string id PK
        string title
        string slug UK
        string status
        json theme
        json questions
    }
    RESPONSES {
        string id PK
        string form_id FK
        json answers
        int is_partial
        string session_id
        string submitted_at
    }
    FORM_EVENTS {
        string id PK
        string form_id FK
        string session_id
        string event_type
        string question_id
        int duration_ms
    }
```

## Hybrid Relational + JSON Trade-offs

- **Why JSON for `questions`, `theme`, and `answers`:** Supports polymorphic question blocks (nested `children` in Contact Info/Address, per-type settings, conditional `logicRules`) without 15+ sparse join tables; atomic saves (`PUT /api/forms/{id}`) preserve exact drag-and-drop ordering.
- **Local vs. Production:** Local development uses native `sqlite3` (`backend/typeform_clone.db`) with `PRAGMA foreign_keys = ON`. Production on Render Free uses a zero-dependency Turso Hrana v2 HTTP adapter (`backend/libsql_adapter.py`) via `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`.
