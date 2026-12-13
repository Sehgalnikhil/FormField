import json
import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Union

from libsql_adapter import LibSQLConnection

DB_PATH = Path(os.environ["FORMFIELD_DB_PATH"]) if os.environ.get("FORMFIELD_DB_PATH") else (
    Path("/tmp/typeform_clone.db")
    if os.environ.get("VERCEL")
    else Path(__file__).parent / "typeform_clone.db"
)
_INITIALIZED = False


def get_db_mode() -> str:
    if os.environ.get("TURSO_DATABASE_URL", "").strip():
        return "turso"
    return "sqlite"


def _require_persistent_db_guard() -> None:
    require_persistent = os.environ.get("FORMFIELD_REQUIRE_PERSISTENT_DB", "").strip().lower() in ("1", "true", "yes")
    if require_persistent and not os.environ.get("TURSO_DATABASE_URL", "").strip() and not os.environ.get("FORMFIELD_DB_PATH", "").strip():
        raise RuntimeError(
            "Persistent database required in production: configure TURSO_DATABASE_URL and TURSO_AUTH_TOKEN "
            "(or FORMFIELD_DB_PATH on a mounted persistent disk)."
        )


def _open_raw_connection() -> Union[sqlite3.Connection, LibSQLConnection]:
    _require_persistent_db_guard()
    turso_url = os.environ.get("TURSO_DATABASE_URL", "").strip()
    if turso_url:
        turso_token = os.environ.get("TURSO_AUTH_TOKEN", "").strip()
        is_local_sqld = turso_url.startswith("http://127.0.0.1") or turso_url.startswith("http://localhost")
        if not turso_token and not is_local_sqld:
            raise RuntimeError("TURSO_AUTH_TOKEN must be set when TURSO_DATABASE_URL is configured.")
        return LibSQLConnection(turso_url, turso_token)

    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def get_connection() -> Union[sqlite3.Connection, LibSQLConnection]:
    global _INITIALIZED
    conn = _open_raw_connection()
    needs_init = not _INITIALIZED or (get_db_mode() == "sqlite" and not DB_PATH.exists())
    if needs_init:
        try:
            _init_schema(conn)
        except Exception:
            conn.close()
            raise
        _INITIALIZED = True
    return conn


def init_db() -> None:
    global _INITIALIZED
    conn = _open_raw_connection()
    try:
        _init_schema(conn)
        _INITIALIZED = True
    finally:
        conn.close()


def _init_schema(conn: sqlite3.Connection) -> None:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS forms (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                slug TEXT NOT NULL UNIQUE,
                theme TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'draft',
                questions TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS responses (
                id TEXT PRIMARY KEY,
                form_id TEXT NOT NULL,
                answers TEXT NOT NULL,
                submitted_at TEXT NOT NULL,
                is_partial INTEGER NOT NULL DEFAULT 0,
                session_id TEXT NOT NULL DEFAULT '',
                FOREIGN KEY (form_id) REFERENCES forms(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS contacts (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                source TEXT NOT NULL DEFAULT 'manual',
                list_name TEXT NOT NULL DEFAULT 'All contacts',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS form_events (
                id TEXT PRIMARY KEY,
                form_id TEXT NOT NULL,
                session_id TEXT NOT NULL,
                event_type TEXT NOT NULL,
                question_id TEXT NOT NULL DEFAULT '',
                duration_ms INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (form_id) REFERENCES forms(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_responses_form_id ON responses(form_id);
            CREATE INDEX IF NOT EXISTS idx_form_events_form_id ON form_events(form_id);

            CREATE TABLE IF NOT EXISTS uploads (
                id TEXT PRIMARY KEY,
                scope TEXT NOT NULL DEFAULT 'response',
                form_id TEXT NOT NULL DEFAULT '',
                stored_name TEXT NOT NULL,
                original_name TEXT NOT NULL,
                content_type TEXT NOT NULL DEFAULT 'application/octet-stream',
                size_bytes INTEGER NOT NULL DEFAULT 0,
                storage_provider TEXT NOT NULL DEFAULT 'local',
                remote_public_id TEXT NOT NULL DEFAULT '',
                remote_resource_type TEXT NOT NULL DEFAULT 'raw',
                remote_url TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_uploads_scope_form_name ON uploads(scope, form_id, stored_name);

            CREATE TABLE IF NOT EXISTS automations (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                trigger_type TEXT NOT NULL,
                form_id TEXT NOT NULL DEFAULT '',
                action_type TEXT NOT NULL,
                config TEXT NOT NULL DEFAULT '{}',
                active INTEGER NOT NULL DEFAULT 1,
                runs INTEGER NOT NULL DEFAULT 0,
                last_run_at TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS automation_logs (
                id TEXT PRIMARY KEY,
                automation_id TEXT NOT NULL,
                status TEXT NOT NULL,
                summary TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (automation_id) REFERENCES automations(id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS idx_automation_logs_auto_id ON automation_logs(automation_id);

            CREATE TABLE IF NOT EXISTS pages (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                slug TEXT NOT NULL UNIQUE,
                headline TEXT NOT NULL,
                subheadline TEXT NOT NULL DEFAULT '',
                cta_label TEXT NOT NULL DEFAULT 'Get started',
                embedded_form_id TEXT NOT NULL DEFAULT '',
                theme_preset TEXT NOT NULL DEFAULT 'plum',
                hero_layout TEXT NOT NULL DEFAULT 'split',
                accent_color TEXT NOT NULL DEFAULT '#3C323F',
                bg_color TEXT NOT NULL DEFAULT '#FAF9FB',
                highlights TEXT NOT NULL DEFAULT '[]',
                status TEXT NOT NULL DEFAULT 'draft',
                views INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS workspace_invites (
                id TEXT PRIMARY KEY,
                workspace_name TEXT NOT NULL DEFAULT 'My workspace',
                email TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'editor',
                status TEXT NOT NULL DEFAULT 'pending',
                token TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS form_versions (
                id TEXT PRIMARY KEY,
                form_id TEXT NOT NULL,
                version_num INTEGER NOT NULL,
                label TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                theme TEXT NOT NULL,
                questions TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (form_id) REFERENCES forms(id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS idx_form_versions_form_id ON form_versions(form_id);

            CREATE TABLE IF NOT EXISTS questions (
                id TEXT NOT NULL,
                form_id TEXT NOT NULL,
                parent_id TEXT NOT NULL DEFAULT '',
                position INTEGER NOT NULL DEFAULT 0,
                type TEXT NOT NULL,
                variant TEXT NOT NULL DEFAULT '',
                title TEXT NOT NULL DEFAULT '',
                description TEXT NOT NULL DEFAULT '',
                required INTEGER NOT NULL DEFAULT 0,
                options TEXT NOT NULL DEFAULT '[]',
                config TEXT NOT NULL DEFAULT '{}',
                PRIMARY KEY (form_id, id),
                FOREIGN KEY (form_id) REFERENCES forms(id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS idx_questions_form_pos ON questions(form_id, position);

            CREATE TABLE IF NOT EXISTS answers (
                id TEXT PRIMARY KEY,
                response_id TEXT NOT NULL,
                form_id TEXT NOT NULL,
                question_id TEXT NOT NULL,
                value TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                FOREIGN KEY (response_id) REFERENCES responses(id) ON DELETE CASCADE,
                FOREIGN KEY (form_id) REFERENCES forms(id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS idx_answers_response_id ON answers(response_id);
            CREATE INDEX IF NOT EXISTS idx_answers_form_question ON answers(form_id, question_id);
            """
        )
        conn.commit()
        columns = {row[1] for row in conn.execute("PRAGMA table_info(responses)")}
        with conn:
            if "is_partial" not in columns:
                conn.execute("ALTER TABLE responses ADD COLUMN is_partial INTEGER NOT NULL DEFAULT 0")
            if "session_id" not in columns:
                conn.execute("ALTER TABLE responses ADD COLUMN session_id TEXT NOT NULL DEFAULT ''")
        seed_if_empty(conn)
        ensure_contact_sales_form(conn)
        ensure_interview_and_university_forms(conn)
        backfill_normalized_relations(conn)


def sync_form_questions(conn: sqlite3.Connection, form_id: str, questions_data: Any) -> None:
    if isinstance(questions_data, str):
        try:
            questions_list = json.loads(questions_data or "[]")
        except Exception:
            questions_list = []
    else:
        questions_list = list(questions_data or [])

    conn.execute("DELETE FROM questions WHERE form_id = ?", (form_id,))
    rows: List[tuple] = []
    pos = 0
    for q in questions_list:
        if not isinstance(q, dict):
            continue
        qid = str(q.get("id") or f"q-{pos}")
        config = {
            k: v
            for k, v in q.items()
            if k not in ("id", "type", "variant", "title", "description", "required", "options", "children")
        }
        rows.append(
            (
                qid,
                form_id,
                "",
                pos,
                str(q.get("type") or "short_text"),
                str(q.get("variant") or ""),
                str(q.get("title") or ""),
                str(q.get("description") or ""),
                1 if q.get("required") else 0,
                json.dumps(q.get("options") or []),
                json.dumps(config),
            )
        )
        pos += 1
        for child in q.get("children") or []:
            if not isinstance(child, dict):
                continue
            cid = str(child.get("id") or f"q-{pos}")
            c_config = {
                k: v
                for k, v in child.items()
                if k not in ("id", "type", "variant", "title", "description", "required", "options", "children")
            }
            rows.append(
                (
                    cid,
                    form_id,
                    qid,
                    pos,
                    str(child.get("type") or "short_text"),
                    str(child.get("variant") or ""),
                    str(child.get("title") or ""),
                    str(child.get("description") or ""),
                    1 if child.get("required") else 0,
                    json.dumps(child.get("options") or []),
                    json.dumps(c_config),
                )
            )
            pos += 1
    if rows:
        conn.executemany(
            """
            INSERT OR REPLACE INTO questions
            (id, form_id, parent_id, position, type, variant, title, description, required, options, config)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            rows,
        )


def sync_response_answers(
    conn: sqlite3.Connection,
    response_id: str,
    form_id: str,
    answers_data: Any,
    created_at: str = "",
) -> None:
    if isinstance(answers_data, str):
        try:
            ans_dict = json.loads(answers_data or "{}")
        except Exception:
            ans_dict = {}
    else:
        ans_dict = dict(answers_data or {})

    ts = created_at or datetime.now(timezone.utc).isoformat()
    conn.execute("DELETE FROM answers WHERE response_id = ?", (response_id,))
    rows = []
    for qid, val in ans_dict.items():
        val_str = json.dumps(val) if isinstance(val, (dict, list)) else str(val if val is not None else "")
        rows.append((f"{response_id}:{qid}", response_id, form_id, str(qid), val_str, ts))
    if rows:
        conn.executemany(
            """
            INSERT OR REPLACE INTO answers (id, response_id, form_id, question_id, value, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            rows,
        )


def backfill_normalized_relations(conn: sqlite3.Connection) -> None:
    q_count = conn.execute("SELECT COUNT(*) FROM questions").fetchone()[0]
    if q_count == 0:
        for f in conn.execute("SELECT id, questions FROM forms").fetchall():
            sync_form_questions(conn, f["id"], f["questions"])
    a_count = conn.execute("SELECT COUNT(*) FROM answers").fetchone()[0]
    if a_count == 0:
        for r in conn.execute("SELECT id, form_id, answers, submitted_at FROM responses").fetchall():
            sync_response_answers(conn, r["id"], r["form_id"], r["answers"], r["submitted_at"])
    conn.commit()


def ensure_contact_sales_form(conn: sqlite3.Connection) -> None:
    existing = conn.execute(
        "SELECT id FROM forms WHERE slug = ? OR id = ?",
        ("contact-sales", "form-contact-sales"),
    ).fetchone()
    if existing:
        return

    now = datetime.now(timezone.utc).isoformat()
    questions = [
        {
            "id": "q1",
            "type": "multiple_choice",
            "title": "How can we help you today?",
            "description": "We'll connect you with the right people.",
            "required": True,
            "options": [
                "I'd like to talk to Sales about Formfield plan options",
                "I need help with my existing Formfield account",
            ],
        },
        {
            "id": "q2_first",
            "type": "short_text",
            "title": "What is your first name?",
            "description": "We'll get you connected with our sales team in under 2 minutes.",
            "required": True,
            "options": [],
        },
        {
            "id": "q2_last",
            "type": "short_text",
            "title": "What is your last name?",
            "description": "",
            "required": True,
            "options": [],
        },
        {
            "id": "q3",
            "type": "email",
            "title": "What's your business email address?",
            "description": "",
            "required": True,
            "options": [],
        },
        {
            "id": "q4",
            "type": "short_text",
            "title": "What is the name of your company?",
            "description": "Tell us about your company!",
            "required": True,
            "options": [],
        },
        {
            "id": "q5",
            "type": "multiple_choice",
            "title": "What is the size of your company?",
            "description": "",
            "required": True,
            "options": ["1-50", "51-250", "251-1000", "1001+"],
        },
        {
            "id": "q6",
            "type": "short_text",
            "title": "Please let us know what country you are based in",
            "description": "Start typing and select from the drop down",
            "required": True,
            "options": [],
            "variant": "dropdown",
        },
        {
            "id": "q7",
            "type": "multiple_choice",
            "title": "What are your organization's needs?",
            "description": "choose all that apply",
            "required": True,
            "multipleSelection": True,
            "options": [
                "AI Moderated Research Flow",
                "CRM Integration",
                "HIPAA Compliance",
                "Local Data Residency",
                "Custom Domain and White Labeling",
                "Admin Features",
                "Single Sign-On (SSO) Integration",
                "Video Questions",
                "ReCAPTCHA",
                "Lead Enrichment",
                "Additional Seats",
                "Other",
            ],
        },
    ]
    theme = {
        "background": "#261F28",
        "textColor": "#FFFFFF",
        "accentColor": "#FFFFFF",
        "buttonTextColor": "#261F28",
    }
    conn.execute(
        """
        INSERT OR IGNORE INTO forms (id, title, description, slug, theme, status, questions, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'published', ?, ?, ?)
        """,
        (
            "form-contact-sales",
            "Contact Formfield Sales",
            "Connect with our sales team about Formfield Enterprise plans.",
            "contact-sales",
            json.dumps(theme),
            json.dumps(questions),
            now,
            now,
        ),
    )
    conn.commit()


def seed_if_empty(conn: sqlite3.Connection) -> None:
    count = conn.execute("SELECT COUNT(*) FROM forms").fetchone()[0]
    if count > 0:
        return

    now = datetime.now(timezone.utc).isoformat()
    sample_forms: List[Dict[str, Any]] = [
        {
            "id": "form-fitco-lead-gen",
            "title": "FitCo Lead Generation",
            "description": "Discover the right training program and book your first HIIT session.",
            "slug": "fitco-lead-gen",
            "theme": {
                "background": "#5E4F0E",
                "textColor": "#FAF9FB",
                "accentColor": "#D9F959",
                "buttonTextColor": "#2A222B",
            },
            "status": "published",
            "questions": [
                {
                    "id": "q1",
                    "type": "multiple_choice",
                    "title": "Are you most interested in...",
                    "description": "Select the training focus that matches your goals.",
                    "required": True,
                    "options": ["Yoga", "Strength", "HIIT"],
                },
                {
                    "id": "q2",
                    "type": "multiple_choice",
                    "title": "Try similar HIIT classes:",
                    "description": "Pick a class format to reserve your complimentary pass.",
                    "required": True,
                    "options": ["Power Hour", "Total Tone", "Cardio Kicks"],
                },
                {
                    "id": "q3",
                    "type": "short_text",
                    "title": "What's your full name?",
                    "description": "We'll use this on your studio check-in pass.",
                    "required": True,
                    "options": [],
                },
                {
                    "id": "q4",
                    "type": "email",
                    "title": "Where should we send your class confirmation?",
                    "description": "No spam—just your booking details and calendar invite.",
                    "required": True,
                    "options": [],
                },
            ],
        },
        {
            "id": "form-product-feedback",
            "title": "Quarterly Subscription Feedback",
            "description": "Help us understand how our current subscription offerings fit your team.",
            "slug": "product-feedback",
            "theme": {
                "background": "#2A222B",
                "textColor": "#FAF9FB",
                "accentColor": "#9B51E0",
                "buttonTextColor": "#FAF9FB",
            },
            "status": "published",
            "questions": [
                {
                    "id": "q1",
                    "type": "multiple_choice",
                    "title": "How do you feel about our current subscription offerings?",
                    "description": "Your honest feedback shapes our upcoming plans.",
                    "required": True,
                    "options": ["Positive", "Neutral", "Mixed", "Negative"],
                },
                {
                    "id": "q2",
                    "type": "yes_no",
                    "title": "Would you be interested in a quarterly subscription model?",
                    "description": "Quarterly billing includes flexible seat adjustments.",
                    "required": True,
                    "options": ["Yes", "No"],
                },
                {
                    "id": "q3",
                    "type": "rating",
                    "title": "How likely are you to recommend our platform to a colleague?",
                    "description": "1 = Not likely at all, 5 = Extremely likely",
                    "required": True,
                    "options": ["1", "2", "3", "4", "5"],
                },
            ],
        },
        {
            "id": "form-customer-onboarding",
            "title": "Customer Onboarding Check-In",
            "description": "Activate your workspace and personalize your first workflow.",
            "slug": "customer-onboarding",
            "theme": {
                "background": "#1F1A24",
                "textColor": "#FAF9FB",
                "accentColor": "#C8A8E9",
                "buttonTextColor": "#2A222B",
            },
            "status": "published",
            "questions": [
                {
                    "id": "q1",
                    "type": "multiple_choice",
                    "title": "What is your primary goal with forms & workflows?",
                    "description": "We'll tailor your starter templates accordingly.",
                    "required": True,
                    "options": [
                        "Lead generation",
                        "Customer onboarding",
                        "Product feedback",
                        "Event registration",
                    ],
                },
                {
                    "id": "q2",
                    "type": "short_text",
                    "title": "Which CRM or marketing tool does your team use?",
                    "description": "e.g., HubSpot, Klaviyo, Slack, Zapier",
                    "required": False,
                    "options": [],
                },
            ],
        },
    ]

    for f in sample_forms:
        conn.execute(
            """
            INSERT INTO forms (id, title, description, slug, theme, status, questions, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                f["id"],
                f["title"],
                f["description"],
                f["slug"],
                json.dumps(f["theme"]),
                f["status"],
                json.dumps(f["questions"]),
                now,
                now,
            ),
        )

    sample_responses = [
        (
            "resp-1",
            "form-fitco-lead-gen",
            json.dumps(
                {
                    "q1": "HIIT",
                    "q2": "Power Hour",
                    "q3": "Robin Smith",
                    "q4": "robin@example.com",
                }
            ),
            now,
        ),
        (
            "resp-2",
            "form-fitco-lead-gen",
            json.dumps(
                {
                    "q1": "Strength",
                    "q2": "Total Tone",
                    "q3": "Alex Rivera",
                    "q4": "alex@example.com",
                }
            ),
            now,
        ),
        (
            "resp-3",
            "form-product-feedback",
            json.dumps({"q1": "Positive", "q2": "Yes", "q3": "5"}),
            now,
        ),
        (
            "resp-4",
            "form-product-feedback",
            json.dumps({"q1": "Mixed", "q2": "Yes", "q3": "4"}),
            now,
        ),
    ]
    for r in sample_responses:
        conn.execute(
            "INSERT INTO responses (id, form_id, answers, submitted_at) VALUES (?, ?, ?, ?)",
            r,
        )
    conn.commit()


def ensure_interview_and_university_forms(conn: sqlite3.Connection) -> None:
    now = datetime.now(timezone.utc).isoformat()
    seeded_specs: List[Dict[str, Any]] = [
        {
            "id": "form-sde-tech-interview",
            "title": "SDE Full-Stack Technical Interview",
            "description": "Candidate engineering background, stack preferences, architecture reasoning, and interview self-assessment.",
            "slug": "sde-technical-interview",
            "theme": {
                "background": "#1F1A24",
                "textColor": "#FAF9FB",
                "accentColor": "#FFFFFF",
                "buttonTextColor": "#191919",
                "fontFamily": "Inter",
                "language": "English",
            },
            "questions": [
                {
                    "id": "q1",
                    "type": "short_text",
                    "title": "What is your full name?",
                    "description": "Enter your name as it appears on your resume.",
                    "required": True,
                    "options": [],
                },
                {
                    "id": "q2",
                    "type": "email",
                    "title": "What is your primary engineering email?",
                    "description": "We'll send your technical evaluation and next-round invite here.",
                    "required": True,
                    "options": [],
                },
                {
                    "id": "q3",
                    "type": "multiple_choice",
                    "title": "Which primary stack are you interviewing for?",
                    "description": "Select the track you feel strongest in.",
                    "required": True,
                    "options": ["Next.js + FastAPI", "React + Node.js", "Python + Django", "Go + Distributed Systems"],
                },
                {
                    "id": "q4",
                    "type": "multiple_choice",
                    "variant": "dropdown",
                    "title": "Select your preferred system design focus",
                    "description": "Used to pair you with the right staff interviewer.",
                    "required": True,
                    "options": ["High-throughput APIs & Caching", "Real-time Collaboration & WebSockets", "Relational Data Modeling & SQLite/Postgres", "Frontend State & Performance"],
                },
                {
                    "id": "q5",
                    "type": "long_text",
                    "title": "Describe the hardest production bug you debugged recently.",
                    "description": "Include root cause, how you isolated it, and the permanent fix.",
                    "required": True,
                    "options": [],
                },
                {
                    "id": "q6",
                    "type": "rating",
                    "title": "How confident are you in your live coding readiness today?",
                    "description": "1 = Warming up, 5 = Ready for staff-level deep dive.",
                    "required": True,
                    "options": ["1", "2", "3", "4", "5"],
                },
            ],
            "responses": [
                ("resp-sde-1", {"q1": "Ananya Sharma", "q2": "ananya.dev@example.com", "q3": "Next.js + FastAPI", "q4": "High-throughput APIs & Caching", "q5": "Resolved an out-of-order autosave race condition in a React builder by serializing writes with an async queue and server revision checks.", "q6": "5"}, 192000),
                ("resp-sde-2", {"q1": "Marcus Chen", "q2": "mchen.eng@example.com", "q3": "Go + Distributed Systems", "q4": "Relational Data Modeling & SQLite/Postgres", "q5": "Fixed SQLite write-lock contention under bursty webhook traffic by enabling WAL mode, adding composite indexes, and batching event inserts.", "q6": "4"}, 245000),
                ("resp-sde-3", {"q1": "Priya Nair", "q2": "priya.nair@example.com", "q3": "React + Node.js", "q4": "Frontend State & Performance", "q5": "Eliminated a 1.8s INP lag on a large drag-and-drop canvas by memoizing row renderers and moving autosave debouncing off the render path.", "q6": "5"}, 164000),
                ("resp-sde-4", {"q1": "Daniel Okafor", "q2": "d.okafor@example.com", "q3": "Python + Django", "q4": "High-throughput APIs & Caching", "q5": "Tracked down a memory leak in an async CSV export worker by streaming rows in chunks instead of buffering full query sets in RAM.", "q6": "4"}, 215000),
            ],
        },
        {
            "id": "form-system-design-quiz",
            "title": "System Design & Backend Assessment",
            "description": "Evaluate backend architecture experience, API reliability practices, and scalability instincts.",
            "slug": "system-design-assessment",
            "theme": {
                "background": "#1F1A24",
                "textColor": "#FAF9FB",
                "accentColor": "#FFFFFF",
                "buttonTextColor": "#191919",
                "fontFamily": "Inter",
                "language": "English",
            },
            "questions": [
                {
                    "id": "q1",
                    "type": "short_text",
                    "title": "Candidate GitHub or Portfolio Handle",
                    "description": "Share your username or portfolio URL.",
                    "required": True,
                    "options": [],
                },
                {
                    "id": "q2",
                    "type": "number",
                    "title": "How many years of production backend experience do you have?",
                    "description": "Enter whole or decimal years (e.g., 2.5).",
                    "required": True,
                    "options": [],
                },
                {
                    "id": "q3",
                    "type": "multiple_choice",
                    "title": "Which database pattern would you pick for multi-tenant analytics?",
                    "description": "Choose the most balanced trade-off.",
                    "required": True,
                    "options": ["Normalized relational tables + indexed foreign keys", "Append-only event log + materialized rollups", "Hybrid JSON schema + relational indexes", "In-memory cache only"],
                },
                {
                    "id": "q4",
                    "type": "yes_no",
                    "title": "Have you implemented idempotency keys for public POST endpoints?",
                    "description": "Prevents duplicate submissions on double-clicks or retries.",
                    "required": True,
                    "options": ["Yes", "No"],
                },
                {
                    "id": "q5",
                    "type": "long_text",
                    "title": "How would you prevent stale autosave requests from overwriting newer edits?",
                    "description": "Outline both client-side and server-side guarantees.",
                    "required": True,
                    "options": [],
                },
                {
                    "id": "q6",
                    "type": "rating",
                    "title": "Rate your comfort designing zero-downtime schema migrations",
                    "description": "1 = Beginner, 5 = Expert.",
                    "required": True,
                    "options": ["1", "2", "3", "4", "5"],
                },
            ],
            "responses": [
                ("resp-sys-1", {"q1": "@rohan-systems", "q2": "4", "q3": "Hybrid JSON schema + relational indexes", "q4": "Yes", "q5": "Queue save mutations sequentially on the client with dirty-snapshot coalescing, and enforce monotonic revision numbers on the API.", "q6": "5"}, 268000),
                ("resp-sys-2", {"q1": "@elena-backend", "q2": "3", "q3": "Normalized relational tables + indexed foreign keys", "q4": "Yes", "q5": "Use AbortController or a single in-flight promise chain on the frontend paired with optimistic concurrency checks in SQLite/Postgres.", "q6": "4"}, 198000),
                ("resp-sys-3", {"q1": "@kevin-cloud", "q2": "2", "q3": "Append-only event log + materialized rollups", "q4": "No", "q5": "Debounce user input, serialize pending saves so at most one PUT is in flight, and flush before navigation or publish.", "q6": "4"}, 175000),
            ],
        },
        {
            "id": "form-uni-course-eval",
            "title": "University Course & Faculty Evaluation",
            "description": "End-of-semester anonymous student feedback for Computer Science & Engineering courses.",
            "slug": "university-course-evaluation",
            "theme": {
                "background": "#1F1A24",
                "textColor": "#FAF9FB",
                "accentColor": "#FFFFFF",
                "buttonTextColor": "#191919",
                "fontFamily": "Inter",
                "language": "English",
            },
            "questions": [
                {
                    "id": "q1",
                    "type": "multiple_choice",
                    "variant": "dropdown",
                    "title": "Select your academic department",
                    "description": "Choose the department offering this course.",
                    "required": True,
                    "options": ["Computer Science & Engineering", "Electrical & Computer Engineering", "Data Science & AI", "Mathematics & Computing"],
                },
                {
                    "id": "q2",
                    "type": "short_text",
                    "title": "Course code & title (e.g., CS-401 Distributed Systems)",
                    "description": "Include section number if applicable.",
                    "required": True,
                    "options": [],
                },
                {
                    "id": "q3",
                    "type": "rating",
                    "title": "How clearly did the instructor explain complex concepts?",
                    "description": "1 = Needs improvement, 5 = Exceptionally clear.",
                    "required": True,
                    "options": ["1", "2", "3", "4", "5"],
                },
                {
                    "id": "q4",
                    "type": "yes_no",
                    "title": "Would you recommend this course to incoming students?",
                    "description": "Your honest recommendation helps peers plan schedules.",
                    "required": True,
                    "options": ["Yes", "No"],
                },
                {
                    "id": "q5",
                    "type": "multiple_choice",
                    "title": "Which format helped you learn the most?",
                    "description": "Select the most impactful component.",
                    "required": True,
                    "options": ["Hands-on lab assignments", "Live architecture walkthroughs", "Weekly TA office hours", "Peer code reviews"],
                },
                {
                    "id": "q6",
                    "type": "long_text",
                    "title": "What is one improvement you would suggest for next semester?",
                    "description": "Be specific about labs, pacing, or grading.",
                    "required": False,
                    "options": [],
                },
            ],
            "responses": [
                ("resp-uni-1", {"q1": "Computer Science & Engineering", "q2": "CS-401 Distributed Systems", "q3": "5", "q4": "Yes", "q5": "Hands-on lab assignments", "q6": "Adding an extra Raft consensus debugging lab would make week 7 even stronger."}, 112000),
                ("resp-uni-2", {"q1": "Data Science & AI", "q2": "DS-310 Machine Learning Systems", "q3": "4", "q4": "Yes", "q5": "Live architecture walkthroughs", "q6": "More starter benchmarks for the final project evaluation."}, 96000),
                ("resp-uni-3", {"q1": "Computer Science & Engineering", "q2": "CS-302 Database Internals", "q3": "5", "q4": "Yes", "q5": "Weekly TA office hours", "q6": "The B+ tree visualizer was super helpful; keep it for future cohorts!"}, 134000),
                ("resp-uni-4", {"q1": "Mathematics & Computing", "q2": "MC-214 Algorithms & Complexity", "q3": "4", "q4": "Yes", "q5": "Peer code reviews", "q6": "Slightly longer turnaround on midterm practice solutions."}, 105000),
            ],
        },
        {
            "id": "form-uni-admissions",
            "title": "University Campus & Admissions Survey",
            "description": "Prospective student profile, program interest, scholarship needs, and campus tour feedback.",
            "slug": "university-admissions-survey",
            "theme": {
                "background": "#1F1A24",
                "textColor": "#FAF9FB",
                "accentColor": "#FFFFFF",
                "buttonTextColor": "#191919",
                "fontFamily": "Inter",
                "language": "English",
            },
            "questions": [
                {
                    "id": "q1",
                    "type": "short_text",
                    "title": "What is your full name?",
                    "description": "Used to personalize your admissions packet.",
                    "required": True,
                    "options": [],
                },
                {
                    "id": "q2",
                    "type": "email",
                    "title": "What is your student or personal email?",
                    "description": "We'll send campus visit follow-ups and scholarship deadlines.",
                    "required": True,
                    "options": [],
                },
                {
                    "id": "q3",
                    "type": "multiple_choice",
                    "variant": "dropdown",
                    "title": "Which degree program are you applying to?",
                    "description": "Select your intended academic level.",
                    "required": True,
                    "options": ["B.S. Computer Science", "M.S. Software Engineering", "M.S. Artificial Intelligence", "Ph.D. Computing Research"],
                },
                {
                    "id": "q4",
                    "type": "number",
                    "title": "What is your expected entry year?",
                    "description": "For example: 2026 or 2027.",
                    "required": True,
                    "options": [],
                },
                {
                    "id": "q5",
                    "type": "yes_no",
                    "title": "Would you like information on merit scholarships & financial aid?",
                    "description": "Our aid office hosts weekly Q&A webinars.",
                    "required": True,
                    "options": ["Yes", "No"],
                },
                {
                    "id": "q6",
                    "type": "rating",
                    "title": "How would you rate your campus tour & info session?",
                    "description": "1 = Poor, 5 = Outstanding.",
                    "required": True,
                    "options": ["1", "2", "3", "4", "5"],
                },
            ],
            "responses": [
                ("resp-adm-1", {"q1": "Maya Kulkarni", "q2": "maya.kulkarni@example.edu", "q3": "M.S. Software Engineering", "q4": "2027", "q5": "Yes", "q6": "5"}, 128000),
                ("resp-adm-2", {"q1": "Liam Gallagher", "q2": "liam.g@example.edu", "q3": "B.S. Computer Science", "q4": "2027", "q5": "Yes", "q6": "4"}, 104000),
                ("resp-adm-3", {"q1": "Sofia Martinez", "q2": "sofia.m@example.edu", "q3": "M.S. Artificial Intelligence", "q4": "2026", "q5": "No", "q6": "5"}, 142000),
            ],
        },
    ]

    inserted_any = False
    for spec in seeded_specs:
        exists = conn.execute("SELECT 1 FROM forms WHERE id = ? OR slug = ?", (spec["id"], spec["slug"])).fetchone()
        if exists:
            continue
        inserted_any = True
        q_json = json.dumps(spec["questions"])
        conn.execute(
            """
            INSERT INTO forms (id, title, description, slug, theme, status, questions, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, 'published', ?, ?, ?)
            """,
            (
                spec["id"],
                spec["title"],
                spec["description"],
                spec["slug"],
                json.dumps(spec["theme"]),
                q_json,
                now,
                now,
            ),
        )
        sync_form_questions(conn, spec["id"], spec["questions"])

        for idx, (resp_id, ans_dict, dur_ms) in enumerate(spec["responses"]):
            sess_id = f"seed-sess-{spec['id']}-{idx + 1}"
            conn.execute(
                """
                INSERT OR IGNORE INTO responses (id, form_id, answers, submitted_at, is_partial, session_id)
                VALUES (?, ?, ?, ?, 0, ?)
                """,
                (resp_id, spec["id"], json.dumps(ans_dict), now, sess_id),
            )
            sync_response_answers(conn, resp_id, spec["id"], ans_dict, now)
            conn.execute(
                """
                INSERT OR IGNORE INTO form_events (id, form_id, session_id, event_type, question_id, duration_ms, created_at)
                VALUES (?, ?, ?, 'view', '', 0, ?)
                """,
                (f"evt-view-{resp_id}", spec["id"], sess_id, now),
            )
            for q in spec["questions"]:
                conn.execute(
                    """
                    INSERT OR IGNORE INTO form_events (id, form_id, session_id, event_type, question_id, duration_ms, created_at)
                    VALUES (?, ?, ?, 'step', ?, 0, ?)
                    """,
                    (f"evt-step-{resp_id}-{q['id']}", spec["id"], sess_id, q["id"], now),
                )
            conn.execute(
                """
                INSERT OR IGNORE INTO form_events (id, form_id, session_id, event_type, question_id, duration_ms, created_at)
                VALUES (?, ?, ?, 'complete', '', ?, ?)
                """,
                (f"evt-done-{resp_id}", spec["id"], sess_id, dur_ms, now),
            )

    if inserted_any:
        conn.commit()
