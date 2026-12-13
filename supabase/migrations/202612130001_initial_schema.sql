-- FormField PostgreSQL / Supabase Initial Schema
-- Mirrors the 10-table SQLite / Turso libSQL schema used by the FastAPI backend.

CREATE TABLE IF NOT EXISTS public.forms (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    slug TEXT NOT NULL UNIQUE,
    theme JSONB NOT NULL DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    questions JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.responses (
    id TEXT PRIMARY KEY,
    form_id TEXT NOT NULL REFERENCES public.forms(id) ON DELETE CASCADE,
    answers JSONB NOT NULL DEFAULT '{}'::jsonb,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_partial BOOLEAN NOT NULL DEFAULT FALSE,
    session_id TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_responses_form_id ON public.responses(form_id);
CREATE INDEX IF NOT EXISTS idx_responses_session_id ON public.responses(session_id);

CREATE TABLE IF NOT EXISTS public.contacts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    source TEXT NOT NULL DEFAULT 'Manual',
    list_name TEXT NOT NULL DEFAULT 'All contacts',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.form_events (
    id TEXT PRIMARY KEY,
    form_id TEXT NOT NULL REFERENCES public.forms(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL,
    event_type TEXT NOT NULL CHECK (event_type IN ('view', 'step', 'partial', 'complete')),
    question_id TEXT NOT NULL DEFAULT '',
    duration_ms INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_form_events_form_id ON public.form_events(form_id);
CREATE INDEX IF NOT EXISTS idx_form_events_session_id ON public.form_events(session_id);

CREATE TABLE IF NOT EXISTS public.uploads (
    id TEXT PRIMARY KEY,
    scope TEXT NOT NULL DEFAULT 'respondent',
    form_id TEXT NOT NULL DEFAULT '',
    stored_name TEXT NOT NULL,
    original_name TEXT NOT NULL,
    content_type TEXT NOT NULL DEFAULT 'application/octet-stream',
    size_bytes BIGINT NOT NULL DEFAULT 0,
    storage_provider TEXT NOT NULL DEFAULT 'local',
    remote_public_id TEXT NOT NULL DEFAULT '',
    remote_resource_type TEXT NOT NULL DEFAULT '',
    remote_url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_uploads_scope_form_name
    ON public.uploads(scope, form_id, stored_name);

CREATE TABLE IF NOT EXISTS public.automations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    trigger_type TEXT NOT NULL DEFAULT 'form_submission',
    form_id TEXT NOT NULL DEFAULT '',
    action_type TEXT NOT NULL DEFAULT 'send_email',
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    runs INTEGER NOT NULL DEFAULT 0,
    last_run_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.automation_logs (
    id TEXT PRIMARY KEY,
    automation_id TEXT NOT NULL REFERENCES public.automations(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'success',
    summary TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_automation_logs_auto_id
    ON public.automation_logs(automation_id);

CREATE TABLE IF NOT EXISTS public.pages (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    headline TEXT NOT NULL DEFAULT '',
    subheadline TEXT NOT NULL DEFAULT '',
    cta_label TEXT NOT NULL DEFAULT 'Get started',
    embedded_form_id TEXT NOT NULL DEFAULT '',
    theme_preset TEXT NOT NULL DEFAULT 'plum',
    hero_layout TEXT NOT NULL DEFAULT 'split',
    accent_color TEXT NOT NULL DEFAULT '#6D28D9',
    bg_color TEXT NOT NULL DEFAULT '#FAF9FB',
    highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    views INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.workspace_invites (
    id TEXT PRIMARY KEY,
    workspace_name TEXT NOT NULL DEFAULT 'My workspace',
    email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'editor',
    status TEXT NOT NULL DEFAULT 'pending',
    token TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.form_versions (
    id TEXT PRIMARY KEY,
    form_id TEXT NOT NULL REFERENCES public.forms(id) ON DELETE CASCADE,
    version_num INTEGER NOT NULL,
    label TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    theme JSONB NOT NULL DEFAULT '{}'::jsonb,
    questions JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_form_versions_form_id
    ON public.form_versions(form_id);
