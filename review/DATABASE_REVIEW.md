# Database Review (SQLite)

## Introspected Schema (`backend/typeform_clone.db`)
Foreign keys enabled per connection (`PRAGMA foreign_keys = ON;`).

```mermaid
erDiagram
    forms ||--o{ responses : "has (ON DELETE CASCADE)"
    forms ||--o{ form_events : "tracks (ON DELETE CASCADE)"

    forms {
        TEXT id PK
        TEXT title
        TEXT description
        TEXT slug UK
        TEXT theme "JSON"
        TEXT status "draft | published"
        TEXT questions "JSON"
        TEXT created_at
        TEXT updated_at
    }
    responses {
        TEXT id PK
        TEXT form_id FK
        TEXT answers "JSON"
        TEXT submitted_at
        INTEGER is_partial
        TEXT session_id
    }
    form_events {
        TEXT id PK
        TEXT form_id FK
        TEXT session_id
        TEXT event_type
        TEXT question_id
        INTEGER duration_ms
        TEXT created_at
    }
    contacts {
        TEXT id PK
        TEXT name
        TEXT email
        TEXT source
        TEXT list_name
        TEXT created_at
    }
```

## Indexes & Integrity
- `forms.slug` has a `UNIQUE` index (`sqlite_autoindex_forms_2`).
- Added `idx_responses_form_id` on `responses(form_id)` and `idx_form_events_form_id` on `form_events(form_id)`.
- JSON columns (`forms.questions`, `forms.theme`, `responses.answers`) support nested Contact Info groups, custom themes, and conditional logic without rigid schema migrations.
- **Deployment Note**: On Vercel serverless, `database.py` uses `/tmp/typeform_clone.db` (ephemeral across cold starts); for durable cloud SQLite persistence, deploy `backend/` on a persistent-disk host (e.g. Render Disk or Fly Volume).

The final clean-database run returned SQLite integrity_check = ok and zero foreign key violations, with four seeded published forms and four responses after test cleanup. Schema initialization now checks the actual response columns before migration and marks initialization complete only after success.
