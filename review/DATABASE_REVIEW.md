# Database Architecture & SQLite Review

## Schema Overview (10 Tables)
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

## Hybrid Relational + JSON Design Trade-offs
- **Why JSON for `questions`, `theme`, `answers`:** Matches Typeform's polymorphic block tree (nested `children` in Contact Info/Address, per-type settings, logic rules) without 15+ sparse join tables; atomic form saves (`PUT /api/forms/{id}`) preserve exact drag-and-drop ordering.
- **Trade-off:** Cannot run SQL `WHERE` clauses directly on individual question attributes without `json_extract()`. Appropriate for this assignment scale.

## Local SQLite vs Production Turso (libSQL)
- **Local Development:** Native `sqlite3` (`backend/typeform_clone.db`) with `PRAGMA foreign_keys = ON;`.
- **Production:** Zero-dependency Turso Hrana v2 HTTP adapter (`backend/libsql_adapter.py`) using `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` (SQLite-compatible libSQL). When `FORMFIELD_REQUIRE_PERSISTENT_DB=true`, `database.py` refuses to silently fall back to ephemeral SQLite.
