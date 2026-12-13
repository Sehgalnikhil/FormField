# FormField Supabase Database Mirror

This directory provides a **PostgreSQL / Supabase** schema mirror (`supabase/migrations/202612130001_initial_schema.sql`), CLI configuration (`config.toml`), and idempotent seed script (`seed.sql`) matching FormField's 10-table SQLite / Turso libSQL data model:

- `forms`
- `responses`
- `contacts`
- `form_events`
- `uploads`
- `automations`
- `automation_logs`
- `pages`
- `workspace_invites`
- `form_versions`

> **Runtime Note:** The active FastAPI backend runs on native **SQLite** locally (`backend/typeform_clone.db`) and **Turso libSQL** in production per the assignment's SQLite requirement. These Supabase migration files allow deploying or inspecting the exact same relational + JSONB schema on PostgreSQL/Supabase if needed.

## Usage with Supabase CLI

```bash
supabase start
supabase db reset
```
