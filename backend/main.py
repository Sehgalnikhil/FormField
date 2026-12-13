import json
import math
import os
import re
import sqlite3
import threading
import urllib.request
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel, Field

from database import (
    get_connection,
    get_db_mode,
    init_db,
    sync_form_questions,
    sync_response_answers,
)
from ai_engine import copilot_edit_form, generate_form_spec
from libsql_adapter import LibSQLIntegrityError
from storage import (
    ALLOWED_MEDIA_EXTENSIONS,
    BLOCKED_RESPONSE_EXTENSIONS,
    fetch_cloudinary_authenticated_bytes,
    fetch_remote_bytes,
    get_storage_mode,
    get_uploads_dir,
    save_media_upload,
    save_response_upload,
)

UPLOADS_DIR = get_uploads_dir()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="FormField API",
    description="Backend API for forms, builder persistence, public responses, and analytics.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class QuestionItem(BaseModel):
    id: str
    type: Literal[
        "short_text",
        "long_text",
        "multiple_choice",
        "email",
        "number",
        "rating",
        "yes_no",
        "date",
    ]
    title: str
    description: str = ""
    required: bool = True
    options: List[str] = Field(default_factory=list)
    columns: List[str] = Field(default_factory=list)
    multipleSelection: bool = False
    randomize: bool = False
    otherOption: bool = False
    noneOption: bool = False
    verticalAlignment: bool = True
    mediaUrl: str = ""
    variant: str = ""
    placeholder: str = ""
    customPlaceholder: bool = False
    maxLengthEnabled: bool = False
    maxLength: Optional[int] = None
    contactProperty: str = ""
    countryCode: str = "+1"
    autofill: bool = False
    scaleMin: Optional[int] = None
    scaleMax: Optional[int] = None
    leftLabel: str = ""
    rightLabel: str = ""
    groupId: str = ""
    groupTitle: str = ""
    children: List["QuestionItem"] = Field(default_factory=list)
    logicRules: List[Dict[str, str]] = Field(default_factory=list)
    alwaysGoTo: str = ""
    hideRules: List[Dict[str, str]] = Field(default_factory=list)
    calculations: List[Dict[str, str]] = Field(default_factory=list)


QuestionItem.model_rebuild()


class WelcomeScreen(BaseModel):
    enabled: bool = False
    title: str = "Welcome to our form"
    description: str = "Takes about 1 minute to complete."
    buttonText: str = "Start"
    imageUrl: str = ""
    showTimeToComplete: bool = True
    showSubmissions: bool = False


class EndingScreen(BaseModel):
    enabled: bool = True
    title: str = "Thanks for completing this form!"
    description: str = "Your response has been saved."
    buttonText: str = "Submit another"
    buttonUrl: str = ""


class FormTheme(BaseModel):
    background: str = "#1F1A24"
    textColor: str = "#FAF9FB"
    accentColor: str = "#FFFFFF"
    buttonTextColor: str = "#191919"
    fontFamily: str = "Inter"
    backgroundImage: str = ""
    welcomeScreen: Optional[WelcomeScreen] = None
    endingScreen: Optional[EndingScreen] = None
    multipleEndings: List[EndingScreen] = Field(default_factory=list)
    maxResponses: Optional[int] = None
    closeDate: str = ""
    closedMessage: str = ""
    bgOverlay: str = "none"
    webhookUrl: str = ""
    layoutMode: Literal["universal", "classic", "card"] = "universal"
    syncToContacts: bool = True
    showBranding: bool = True
    showNavigationArrows: bool = True
    showProgressBar: bool = True
    formMode: Literal["universal", "lead_qualification", "knowledge_quiz", "match_quiz"] = "universal"
    language: str = "English"
    syncToContacts: bool = True
    showBranding: bool = True
    showNavigationArrows: bool = True
    showProgressBar: bool = True
    formMode: Literal["universal", "lead_qualification", "knowledge_quiz", "match_quiz"] = "universal"
    language: str = "English"


class FormCreate(BaseModel):
    title: str = "Untitled form"
    description: str = ""
    slug: Optional[str] = None
    theme: Optional[FormTheme] = None
    questions: Optional[List[QuestionItem]] = None


class FormUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    slug: Optional[str] = None
    theme: Optional[FormTheme] = None
    status: Optional[Literal["draft", "published"]] = None
    questions: Optional[List[QuestionItem]] = None


class PromptGenerateRequest(BaseModel):
    prompt: str


class ResponseSubmit(BaseModel):
    answers: Dict[str, Any]
    sessionId: str = ""


class ContactCreate(BaseModel):
    name: str = "Demo Contact"
    email: str
    source: Literal["manual", "imported", "form"] = "manual"
    listName: str = "All contacts"


class ContactUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    listName: Optional[str] = None


class AutomationCreate(BaseModel):
    name: str = ""
    triggerType: Literal["form_submission", "contact_created", "scheduled"] = "form_submission"
    formId: str = ""
    actionType: Literal["send_email", "send_sms", "add_contact", "webhook"] = "send_email"
    config: Dict[str, Any] = Field(default_factory=dict)
    active: bool = True


class AutomationUpdate(BaseModel):
    name: Optional[str] = None
    triggerType: Optional[Literal["form_submission", "contact_created", "scheduled"]] = None
    formId: Optional[str] = None
    actionType: Optional[Literal["send_email", "send_sms", "add_contact", "webhook"]] = None
    config: Optional[Dict[str, Any]] = None
    active: Optional[bool] = None


def slugify(text: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return base or "form"


def row_to_form(row: Any, response_count: int = 0) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "title": row["title"],
        "description": row["description"],
        "slug": row["slug"],
        "theme": json.loads(row["theme"]),
        "status": row["status"],
        "questions": json.loads(row["questions"]),
        "responseCount": response_count,
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


@app.get("/")
def root_health():
    return {"status": "ok", "service": "formfield-api"}


@app.get("/api/health")
def health_check():
    conn = get_connection()
    try:
        conn.execute("SELECT 1").fetchone()
    finally:
        conn.close()
    return {
        "status": "ok",
        "database": get_db_mode(),
        "storage": get_storage_mode(),
    }


@app.get("/api/forms")
def list_forms():
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT f.*, COUNT(r.id) as resp_count
            FROM forms f
            LEFT JOIN responses r ON r.form_id = f.id AND COALESCE(r.is_partial, 0) = 0
            GROUP BY f.id
            ORDER BY f.updated_at DESC
            """
        ).fetchall()
        return [row_to_form(row, row["resp_count"]) for row in rows]
    finally:
        conn.close()


@app.post("/api/forms", status_code=201)
def create_form(payload: FormCreate):
    conn = get_connection()
    try:
        form_id = f"form-{uuid.uuid4().hex[:8]}"
        now = datetime.now(timezone.utc).isoformat()
        base_slug = slugify(payload.slug or payload.title)
        slug = f"{base_slug}-{uuid.uuid4().hex[:4]}"
        theme = (payload.theme or FormTheme()).model_dump()
        default_questions = payload.questions or [
            QuestionItem(
                id="q1",
                type="multiple_choice",
                title="",
                description="",
                required=False,
                options=["Choice 1", "Choice 2"],
                verticalAlignment=True,
            ),
        ]
        questions_json = json.dumps([q.model_dump() for q in default_questions])

        conn.execute(
            """
            INSERT INTO forms (id, title, description, slug, theme, status, questions, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?)
            """,
            (
                form_id,
                payload.title,
                payload.description,
                slug,
                json.dumps(theme),
                questions_json,
                now,
                now,
            ),
        )
        sync_form_questions(conn, form_id, questions_json)
        conn.commit()
        row = conn.execute("SELECT * FROM forms WHERE id = ?", (form_id,)).fetchone()
        return row_to_form(row, 0)
    finally:
        conn.close()


class AIChatRequest(BaseModel):
    message: str


class AICopilotRequest(BaseModel):
    command: str
    questions: List[Dict[str, Any]] = Field(default_factory=list)
    theme: Dict[str, Any] = Field(default_factory=dict)


@app.post("/api/forms/generate", status_code=201)
def generate_form_from_prompt(payload: PromptGenerateRequest):
    prompt_text = payload.prompt.strip()
    if not prompt_text:
        raise HTTPException(status_code=400, detail="Prompt cannot be empty")

    spec = generate_form_spec(prompt_text)
    questions = [QuestionItem(**q) for q in spec["questions"]]
    created = create_form(
        FormCreate(
            title=spec["title"],
            description=spec["description"],
            theme=FormTheme(),
            questions=questions,
        )
    )
    created["aiMode"] = spec.get("mode", "smart_template")
    return created


@app.post("/api/ai/chat")
def ai_workspace_chat(payload: AIChatRequest):
    msg = payload.message.strip()
    if not msg:
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    lower = msg.lower()

    is_analytics_query = any(
        k in lower
        for k in ("summary", "summarize", "how many", "stats", "analytics", "top form", "contacts", "responses", "status", "list forms", "automations", "pages")
    ) and not any(k in lower for k in ("create", "build", "make", "generate", "design"))

    if is_analytics_query:
        conn = get_connection()
        try:
            forms_count = conn.execute("SELECT COUNT(*) FROM forms").fetchone()[0]
            published_count = conn.execute("SELECT COUNT(*) FROM forms WHERE status = 'published'").fetchone()[0]
            resp_count = conn.execute("SELECT COUNT(*) FROM responses WHERE COALESCE(is_partial, 0) = 0").fetchone()[0]
            contacts_count = conn.execute("SELECT COUNT(*) FROM contacts").fetchone()[0]
            autos_count = conn.execute("SELECT COUNT(*) FROM automations WHERE active = 1").fetchone()[0]
            pages_count = conn.execute("SELECT COUNT(*) FROM pages").fetchone()[0]
            top_form = conn.execute(
                """
                SELECT f.title, COUNT(r.id) as cnt
                FROM forms f
                LEFT JOIN responses r ON r.form_id = f.id AND COALESCE(r.is_partial, 0) = 0
                GROUP BY f.id
                ORDER BY cnt DESC, f.updated_at DESC
                LIMIT 1
                """
            ).fetchone()
            top_line = (
                f" Top form: \"{top_form['title']}\" ({top_form['cnt']} responses)."
                if top_form
                else ""
            )
            return {
                "reply": (
                    f"Workspace snapshot: {forms_count} forms ({published_count} live), "
                    f"{resp_count} completed responses, {contacts_count} contacts, "
                    f"{autos_count} active automations, and {pages_count} landing pages.{top_line}"
                ),
                "createdForm": None,
                "mode": "workspace_live",
            }
        finally:
            conn.close()

    spec = generate_form_spec(msg)
    questions = [QuestionItem(**q) for q in spec["questions"]]
    created = create_form(
        FormCreate(
            title=spec["title"],
            description=spec["description"],
            theme=FormTheme(),
            questions=questions,
        )
    )
    mode_label = "LLM" if spec.get("mode") == "llm" else "Smart AI Builder"
    return {
        "reply": f"Created \"{created['title']}\" with {len(created['questions'])} questions ({mode_label}). Open it in the builder to customize or publish.",
        "createdForm": created,
        "mode": spec.get("mode", "smart_template"),
    }


@app.post("/api/ai/copilot")
def ai_builder_copilot(payload: AICopilotRequest):
    cmd = payload.command.strip()
    if not cmd:
        raise HTTPException(status_code=400, detail="Command cannot be empty")
    return copilot_edit_form(cmd, payload.questions, payload.theme)


@app.get("/api/forms/{form_id}")
def get_form(form_id: str):
    conn = get_connection()
    try:
        row = conn.execute(
            """
            SELECT f.*, COUNT(r.id) as resp_count
            FROM forms f
            LEFT JOIN responses r ON r.form_id = f.id AND COALESCE(r.is_partial, 0) = 0
            WHERE f.id = ?
            GROUP BY f.id
            """,
            (form_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Form not found")
        return row_to_form(row, row["resp_count"])
    finally:
        conn.close()


@app.put("/api/forms/{form_id}")
def update_form(form_id: str, payload: FormUpdate):
    conn = get_connection()
    try:
        existing = conn.execute("SELECT * FROM forms WHERE id = ?", (form_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Form not found")

        now = datetime.now(timezone.utc).isoformat()
        title = payload.title if payload.title is not None else existing["title"]
        description = payload.description if payload.description is not None else existing["description"]
        slug = payload.slug if payload.slug is not None else existing["slug"]
        status = payload.status if payload.status is not None else existing["status"]
        theme = json.dumps(payload.theme.model_dump()) if payload.theme is not None else existing["theme"]
        questions = (
            json.dumps([q.model_dump() for q in payload.questions])
            if payload.questions is not None
            else existing["questions"]
        )

        try:
            conn.execute(
                """
                UPDATE forms
                SET title = ?, description = ?, slug = ?, theme = ?, status = ?, questions = ?, updated_at = ?
                WHERE id = ?
                """,
                (title, description, slug, theme, status, questions, now, form_id),
            )
            sync_form_questions(conn, form_id, questions)
            conn.commit()
        except (sqlite3.IntegrityError, LibSQLIntegrityError):
            raise HTTPException(status_code=409, detail="A form with that URL slug already exists.")
        row = conn.execute(
            """
            SELECT f.*, COUNT(r.id) as resp_count
            FROM forms f
            LEFT JOIN responses r ON r.form_id = f.id AND COALESCE(r.is_partial, 0) = 0
            WHERE f.id = ?
            GROUP BY f.id
            """,
            (form_id,),
        ).fetchone()
        return row_to_form(row, row["resp_count"])
    finally:
        conn.close()


@app.post("/api/forms/{form_id}/publish")
def publish_form(form_id: str):
    res = update_form(form_id, FormUpdate(status="published"))
    conn = get_connection()
    try:
        cnt = conn.execute(
            "SELECT COUNT(*) FROM form_versions WHERE form_id = ?", (form_id,)
        ).fetchone()[0]
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            INSERT INTO form_versions (id, form_id, version_num, label, title, description, theme, questions, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                f"ver-{uuid.uuid4().hex[:8]}",
                form_id,
                cnt + 1,
                f"Published v{cnt + 1}",
                res["title"],
                res["description"],
                json.dumps(res["theme"]),
                json.dumps(res["questions"]),
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return res


@app.get("/api/forms/{form_id}/versions")
def list_form_versions(form_id: str):
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM form_versions WHERE form_id = ? ORDER BY version_num DESC",
            (form_id,),
        ).fetchall()
        return [
            {
                "id": r["id"],
                "formId": r["form_id"],
                "versionNum": r["version_num"],
                "label": r["label"],
                "title": r["title"],
                "description": r["description"],
                "theme": json.loads(r["theme"]),
                "questions": json.loads(r["questions"]),
                "createdAt": r["created_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


@app.post("/api/forms/{form_id}/versions", status_code=201)
def create_form_version(form_id: str):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM forms WHERE id = ?", (form_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Form not found")
        cnt = conn.execute(
            "SELECT COUNT(*) FROM form_versions WHERE form_id = ?", (form_id,)
        ).fetchone()[0]
        now = datetime.now(timezone.utc).isoformat()
        vid = f"ver-{uuid.uuid4().hex[:8]}"
        label = f"Snapshot v{cnt + 1}"
        conn.execute(
            """
            INSERT INTO form_versions (id, form_id, version_num, label, title, description, theme, questions, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                vid,
                form_id,
                cnt + 1,
                label,
                row["title"],
                row["description"],
                row["theme"],
                row["questions"],
                now,
            ),
        )
        conn.commit()
        return {
            "id": vid,
            "formId": form_id,
            "versionNum": cnt + 1,
            "label": label,
            "createdAt": now,
        }
    finally:
        conn.close()


@app.post("/api/forms/{form_id}/versions/{version_id}/restore")
def restore_form_version(form_id: str, version_id: str):
    conn = get_connection()
    try:
        ver = conn.execute(
            "SELECT * FROM form_versions WHERE id = ? AND form_id = ?",
            (version_id, form_id),
        ).fetchone()
        if not ver:
            raise HTTPException(status_code=404, detail="Version not found")
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            UPDATE forms
            SET title = ?, description = ?, theme = ?, questions = ?, updated_at = ?
            WHERE id = ?
            """,
            (ver["title"], ver["description"], ver["theme"], ver["questions"], now, form_id),
        )
        sync_form_questions(conn, form_id, ver["questions"])
        conn.commit()
        row = conn.execute(
            """
            SELECT f.*, COUNT(r.id) as resp_count
            FROM forms f
            LEFT JOIN responses r ON r.form_id = f.id AND COALESCE(r.is_partial, 0) = 0
            WHERE f.id = ?
            GROUP BY f.id
            """,
            (form_id,),
        ).fetchone()
        return row_to_form(row, row["resp_count"])
    finally:
        conn.close()


@app.post("/api/forms/{form_id}/duplicate", status_code=201)
def duplicate_form(form_id: str):
    conn = get_connection()
    try:
        existing = conn.execute("SELECT * FROM forms WHERE id = ?", (form_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Form not found")
        new_id = f"form-{uuid.uuid4().hex[:8]}"
        now = datetime.now(timezone.utc).isoformat()
        new_title = f"{existing['title']} (Copy)"
        new_slug = f"{slugify(new_title)}-{uuid.uuid4().hex[:4]}"

        orig_questions = json.loads(existing["questions"])
        id_map: Dict[str, str] = {}
        for q in orig_questions:
            old_qid = q.get("id", "")
            if old_qid:
                id_map[old_qid] = f"q-{uuid.uuid4().hex[:8]}"
            for child in q.get("children") or []:
                old_cid = child.get("id", "")
                if old_cid:
                    id_map[old_cid] = f"q-{uuid.uuid4().hex[:8]}"

        def remap_question(q: Dict[str, Any]) -> Dict[str, Any]:
            cloned = dict(q)
            if cloned.get("id") in id_map:
                cloned["id"] = id_map[cloned["id"]]
            if cloned.get("alwaysGoTo") in id_map:
                cloned["alwaysGoTo"] = id_map[cloned["alwaysGoTo"]]
            if cloned.get("logicRules"):
                cloned["logicRules"] = [
                    {
                        **rule,
                        **({"targetId": id_map.get(rule["targetId"], rule["targetId"])} if "targetId" in rule else {}),
                        **({"jumpToQuestionId": id_map.get(rule["jumpToQuestionId"], rule["jumpToQuestionId"])} if "jumpToQuestionId" in rule else {}),
                    }
                    for rule in cloned["logicRules"]
                ]
            if cloned.get("hideRules"):
                cloned["hideRules"] = [
                    {
                        **rule,
                        **({"sourceQuestionId": id_map.get(rule["sourceQuestionId"], rule["sourceQuestionId"])} if "sourceQuestionId" in rule else {}),
                    }
                    for rule in cloned["hideRules"]
                ]
            if cloned.get("children"):
                cloned["children"] = [remap_question(c) for c in cloned["children"]]
            return cloned

        remapped_questions = json.dumps([remap_question(q) for q in orig_questions])

        conn.execute(
            """
            INSERT INTO forms (id, title, description, slug, theme, status, questions, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?)
            """,
            (
                new_id,
                new_title,
                existing["description"],
                new_slug,
                existing["theme"],
                remapped_questions,
                now,
                now,
            ),
        )
        sync_form_questions(conn, new_id, remapped_questions)
        conn.commit()
        row = conn.execute("SELECT * FROM forms WHERE id = ?", (new_id,)).fetchone()
        return row_to_form(row, 0)
    finally:
        conn.close()


@app.delete("/api/forms/{form_id}")
def delete_form(form_id: str):
    conn = get_connection()
    try:
        cur = conn.execute("DELETE FROM forms WHERE id = ?", (form_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Form not found")
        conn.execute("DELETE FROM uploads WHERE scope = 'response' AND form_id = ?", (form_id,))
        conn.commit()
        return {"deleted": True, "id": form_id}
    finally:
        conn.close()


class FormEventRequest(BaseModel):
    sessionId: str
    eventType: Literal["view", "step", "partial", "complete"]
    questionId: str = ""
    durationMs: int = 0


def check_form_open(conn: Any, row: Any) -> None:
    theme = json.loads(row["theme"]) if row["theme"] else {}
    closed_msg = (theme.get("closedMessage") or "").strip()
    close_date = (theme.get("closeDate") or "").strip()
    if close_date:
        try:
            cutoff = datetime.fromisoformat(close_date.replace("Z", "+00:00"))
            if cutoff.tzinfo is None:
                cutoff = cutoff.replace(tzinfo=timezone.utc)
            if datetime.now(timezone.utc) > cutoff:
                raise HTTPException(
                    status_code=410,
                    detail=closed_msg or "This form has closed and is no longer accepting responses.",
                )
        except ValueError:
            pass
    max_resp = theme.get("maxResponses")
    if isinstance(max_resp, int) and max_resp > 0:
        cnt = conn.execute(
            "SELECT COUNT(*) FROM responses WHERE form_id = ? AND COALESCE(is_partial, 0) = 0",
            (row["id"],),
        ).fetchone()[0]
        if cnt >= max_resp:
            raise HTTPException(
                status_code=410,
                detail=closed_msg or "This form has reached its maximum response limit.",
            )


@app.get("/api/public/forms/{slug}")
def get_public_form(slug: str):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM forms WHERE slug = ?", (slug,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Form not found")
        if row["status"] != "published":
            raise HTTPException(status_code=404, detail="Form is not published")
        check_form_open(conn, row)
        cnt = conn.execute(
            "SELECT COUNT(*) FROM responses WHERE form_id = ? AND COALESCE(is_partial, 0) = 0",
            (row["id"],),
        ).fetchone()[0]
        return row_to_form(row, cnt)
    finally:
        conn.close()


@app.post("/api/public/forms/{slug}/upload")
async def upload_public_file(slug: str, file: UploadFile = File(...)):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM forms WHERE slug = ?", (slug,)).fetchone()
        if not row or row["status"] != "published":
            raise HTTPException(status_code=404, detail="Form not found")
        check_form_open(conn, row)
        form_id = row["id"]
    finally:
        conn.close()

    orig_name = Path(file.filename or "upload.bin").name
    ext = Path(orig_name).suffix.lower()
    if ext in BLOCKED_RESPONSE_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"File type {ext} is not allowed")

    size_limit = 10 * 1024 * 1024
    content = await file.read(size_limit + 1)
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(content) > size_limit:
        raise HTTPException(status_code=413, detail="File exceeds 10 MB limit")

    safe_name = re.sub(r"[^a-zA-Z0-9._-]", "_", orig_name) or "upload.bin"
    stored_name = f"{uuid.uuid4().hex[:8]}_{safe_name}"
    content_type = file.content_type or "application/octet-stream"

    try:
        stored_meta = save_response_upload(
            form_id=form_id,
            stored_name=stored_name,
            original_name=orig_name,
            content=content,
            content_type=content_type,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO uploads (
                id, scope, form_id, stored_name, original_name, content_type,
                size_bytes, storage_provider, remote_public_id, remote_resource_type,
                remote_url, created_at
            )
            VALUES (?, 'response', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                f"upl-{uuid.uuid4().hex[:10]}",
                form_id,
                stored_name,
                orig_name,
                content_type,
                len(content),
                stored_meta["storage_provider"],
                stored_meta["remote_public_id"],
                stored_meta["remote_resource_type"],
                stored_meta["remote_url"],
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()

    size_kb = max(1, round(len(content) / 1024))
    return {
        "fileName": orig_name,
        "sizeKb": size_kb,
        "url": f"/api/uploads/{form_id}/{stored_name}",
    }


@app.get("/api/uploads/{form_id}/{filename}")
def download_uploaded_file(form_id: str, filename: str):
    safe_form = re.sub(r"[^a-zA-Z0-9_-]", "", form_id)
    safe_file = Path(filename).name

    conn = get_connection()
    try:
        meta = conn.execute(
            """
            SELECT * FROM uploads
            WHERE scope = 'response' AND form_id = ? AND stored_name = ?
            """,
            (safe_form, safe_file),
        ).fetchone()
    finally:
        conn.close()

    if meta and meta["storage_provider"] == "cloudinary":
        try:
            data = fetch_cloudinary_authenticated_bytes(
                public_id=meta["remote_public_id"],
                resource_type=meta["remote_resource_type"] or "raw",
                delivery_type="authenticated",
            )
        except RuntimeError as exc:
            raise HTTPException(status_code=502, detail=str(exc))
        disp_name = re.sub(r'["\\/\r\n]', "_", meta["original_name"] or safe_file)
        return Response(
            content=data,
            media_type=meta["content_type"] or "application/octet-stream",
            headers={
                "Content-Disposition": f'attachment; filename="{disp_name}"',
                "X-Content-Type-Options": "nosniff",
            },
        )

    target = get_uploads_dir() / safe_form / safe_file
    if not target.is_file():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(target, filename=safe_file)


MEDIA_DIR = UPLOADS_DIR / "media"
MEDIA_DIR.mkdir(parents=True, exist_ok=True)


@app.post("/api/media/upload")
async def upload_media_file(file: UploadFile = File(...)):
    orig_name = Path(file.filename or "image.png").name
    ext = Path(orig_name).suffix.lower()
    if ext not in ALLOWED_MEDIA_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported image format: {ext or 'unknown'}")

    size_limit = 4 * 1024 * 1024
    content = await file.read(size_limit + 1)
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded image is empty")
    if len(content) > size_limit:
        raise HTTPException(status_code=413, detail="Image exceeds 4 MB limit")

    safe_name = re.sub(r"[^a-zA-Z0-9._-]", "_", orig_name) or "image.png"
    stored_name = f"{uuid.uuid4().hex[:8]}_{safe_name}"
    content_type = file.content_type or "image/png"

    try:
        stored_meta = save_media_upload(
            stored_name=stored_name,
            original_name=orig_name,
            content=content,
            content_type=content_type,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO uploads (
                id, scope, form_id, stored_name, original_name, content_type,
                size_bytes, storage_provider, remote_public_id, remote_resource_type,
                remote_url, created_at
            )
            VALUES (?, 'media', '', ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                f"med-{uuid.uuid4().hex[:10]}",
                stored_name,
                orig_name,
                content_type,
                len(content),
                stored_meta["storage_provider"],
                stored_meta["remote_public_id"],
                stored_meta["remote_resource_type"],
                stored_meta["remote_url"],
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()

    return {
        "fileName": orig_name,
        "url": f"/api/media/{stored_name}",
        "sizeKb": max(1, round(len(content) / 1024)),
    }


@app.get("/api/media")
def list_media_files():
    items = []
    seen = set()
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM uploads WHERE scope = 'media' ORDER BY created_at DESC"
        ).fetchall()
        for row in rows:
            seen.add(row["stored_name"])
            items.append(
                {
                    "fileName": row["original_name"],
                    "url": f"/api/media/{row['stored_name']}",
                    "sizeKb": max(1, round((row["size_bytes"] or 0) / 1024)),
                }
            )
    finally:
        conn.close()

    if MEDIA_DIR.exists():
        for p in sorted(MEDIA_DIR.iterdir(), key=lambda x: x.stat().st_mtime, reverse=True):
            if p.is_file() and p.name not in seen:
                items.append(
                    {
                        "fileName": p.name.split("_", 1)[-1] if "_" in p.name else p.name,
                        "url": f"/api/media/{p.name}",
                        "sizeKb": max(1, round(p.stat().st_size / 1024)),
                    }
                )
    return items


@app.get("/api/media/{filename}")
def serve_media_file(filename: str):
    safe_file = Path(filename).name
    conn = get_connection()
    try:
        meta = conn.execute(
            "SELECT * FROM uploads WHERE scope = 'media' AND stored_name = ?",
            (safe_file,),
        ).fetchone()
    finally:
        conn.close()

    if meta and meta["storage_provider"] == "cloudinary" and meta["remote_url"]:
        try:
            data = fetch_remote_bytes(meta["remote_url"])
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Failed to fetch media: {exc}")
        return Response(
            content=data,
            media_type=meta["content_type"] or "image/png",
            headers={"Cache-Control": "public, max-age=86400"},
        )

    target = MEDIA_DIR / safe_file
    if not target.is_file():
        raise HTTPException(status_code=404, detail="Media file not found")
    return FileResponse(target)


@app.post("/api/public/forms/{slug}/events", status_code=201)
def record_form_event(slug: str, payload: FormEventRequest):
    conn = get_connection()
    try:
        row = conn.execute("SELECT id, status FROM forms WHERE slug = ?", (slug,)).fetchone()
        if not row or row["status"] != "published":
            raise HTTPException(status_code=404, detail="Form not found")
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            INSERT INTO form_events (id, form_id, session_id, event_type, question_id, duration_ms, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                f"evt-{uuid.uuid4().hex[:8]}",
                row["id"],
                payload.sessionId,
                payload.eventType,
                payload.questionId,
                max(0, payload.durationMs),
                now,
            ),
        )
        conn.commit()
        return {"recorded": True}
    finally:
        conn.close()


def is_question_hidden(q: Dict[str, Any], answers: Dict[str, Any]) -> bool:
    for rule in q.get("hideRules") or []:
        src_id = rule.get("sourceQuestionId", "")
        op = rule.get("operator", "is")
        expected = str(rule.get("value", "") or "").strip().lower()
        actual = str(answers.get(src_id, "") or "").strip().lower()
        if op == "is" and actual == expected:
            return True
        if op == "is_not" and actual != expected:
            return True
        if op == "contains" and expected and expected in actual:
            return True
        if op == "not_contains" and expected and expected not in actual:
            return True
    return False


def get_reachable_question_ids(questions: List[Dict[str, Any]], answers: Dict[str, Any]) -> set:
    if not questions:
        return set()
    id_to_idx = {q.get("id"): idx for idx, q in enumerate(questions)}
    reachable = set()
    idx = 0
    visited = set()
    while 0 <= idx < len(questions) and idx not in visited:
        visited.add(idx)
        q = questions[idx]
        if is_question_hidden(q, answers):
            idx += 1
            continue
        qid = q.get("id")
        if qid:
            reachable.add(qid)
        val = str(answers.get(qid, "") or "").strip()
        jump_target = ""
        for rule in q.get("logicRules") or []:
            if rule.get("answer") and rule.get("answer") == val:
                jump_target = rule.get("jumpToQuestionId", "")
                break
        if not jump_target:
            jump_target = q.get("alwaysGoTo") or ""
        if jump_target == "__END__":
            return reachable
        if jump_target and jump_target in id_to_idx:
            idx = id_to_idx[jump_target]
            continue
        idx += 1
    return reachable


@app.post("/api/public/forms/{slug}/partial", status_code=201)
def save_partial_response(slug: str, payload: ResponseSubmit):
    conn = get_connection()
    try:
        form = conn.execute("SELECT * FROM forms WHERE slug = ?", (slug,)).fetchone()
        if not form or form["status"] != "published":
            raise HTTPException(status_code=404, detail="Form not found")
        check_form_open(conn, form)
        now = datetime.now(timezone.utc).isoformat()
        sid = payload.sessionId or f"sess-{uuid.uuid4().hex[:8]}"
        existing = conn.execute(
            "SELECT id FROM responses WHERE form_id = ? AND session_id = ? AND is_partial = 1",
            (form["id"], sid),
        ).fetchone()
        if existing:
            conn.execute(
                "UPDATE responses SET answers = ?, submitted_at = ? WHERE id = ?",
                (json.dumps(payload.answers or {}), now, existing["id"]),
            )
            rid = existing["id"]
        else:
            rid = f"part-{uuid.uuid4().hex[:8]}"
            conn.execute(
                """
                INSERT INTO responses (id, form_id, answers, submitted_at, is_partial, session_id)
                VALUES (?, ?, ?, ?, 1, ?)
                """,
                (rid, form["id"], json.dumps(payload.answers or {}), now, sid),
            )
        sync_response_answers(conn, rid, form["id"], payload.answers or {}, now)
        conn.commit()
        return {"id": rid, "saved": True}
    finally:
        conn.close()


@app.post("/api/public/forms/{slug}/responses", status_code=201)
def submit_response(slug: str, payload: ResponseSubmit):
    conn = get_connection()
    try:
        form = conn.execute("SELECT * FROM forms WHERE slug = ?", (slug,)).fetchone()
        if not form:
            raise HTTPException(status_code=404, detail="Form not found")
        if form["status"] != "published":
            raise HTTPException(status_code=404, detail="Form is not published")
        def previous_receipt():
            if not payload.sessionId:
                return None
            existing = conn.execute(
                "SELECT id, submitted_at, answers FROM responses WHERE form_id = ? AND session_id = ? AND is_partial = 0 LIMIT 1",
                (form["id"], payload.sessionId),
            ).fetchone()
            if existing:
                return {"id": existing["id"], "formId": form["id"], "submittedAt": existing["submitted_at"],
                        "score": json.loads(existing["answers"]).get("__score")}
            return None

        receipt = previous_receipt()
        if receipt:
            return receipt
        check_form_open(conn, form)

        questions = json.loads(form["questions"])
        answers = payload.answers or {}
        reachable_ids = get_reachable_question_ids(questions, answers)
        def validate_single_question(item: Dict[str, Any]) -> None:
            iid = item.get("id", "")
            val = str(answers.get(iid, "") or "").strip()
            if item.get("required") and not val:
                raise HTTPException(
                    status_code=422,
                    detail=f"Question '{item.get('title', iid)}' is required.",
                )
            if val:
                qtype = item.get("type")
                qvar = item.get("variant", "")
                if item.get("maxLengthEnabled") and item.get("maxLength"):
                    max_len = int(item["maxLength"])
                    if len(val) > max_len:
                        raise HTTPException(
                            status_code=422,
                            detail=f"'{item.get('title', iid)}' exceeds maximum length of {max_len} characters.",
                        )
                if qtype == "email" and not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", val):
                    raise HTTPException(
                        status_code=422,
                        detail=f"Invalid email address for '{item.get('title', iid)}'.",
                    )
                if qvar == "phone":
                    digits = re.sub(r"\D", "", val)
                    if len(digits) < 7 or len(digits) > 15:
                        raise HTTPException(
                            status_code=422,
                            detail=f"Invalid phone number for '{item.get('title', iid)}'.",
                        )
                if qvar == "website" and not re.match(r"^https?://[^\s]+\.[^\s]+", val, re.IGNORECASE):
                    raise HTTPException(
                        status_code=422,
                        detail=f"Invalid website URL for '{item.get('title', iid)}'.",
                    )
                if qtype in ("number", "rating"):
                    try:
                        num_val = float(val)
                    except ValueError:
                        raise HTTPException(
                            status_code=422,
                            detail=f"Numeric value required for '{item.get('title', iid)}'.",
                        )
                    if not math.isfinite(num_val):
                        raise HTTPException(
                            status_code=422,
                            detail=f"Finite numeric value required for '{item.get('title', iid)}'.",
                        )
                    if qtype == "rating":
                        default_min = 0 if qvar == "nps" else 1
                        default_max = 10 if qvar == "nps" else 5
                        min_val = item.get("scaleMin") if item.get("scaleMin") is not None else default_min
                        max_val = item.get("scaleMax") if item.get("scaleMax") is not None else default_max
                        if num_val < float(min_val) or num_val > float(max_val):
                            raise HTTPException(
                                status_code=422,
                                detail=f"Rating for '{item.get('title', iid)}' must be between {min_val} and {max_val}.",
                            )
                if qtype == "yes_no":
                    allowed_yn = set(item.get("options") or ["Yes", "No"])
                    if val not in allowed_yn:
                        raise HTTPException(
                            status_code=422,
                            detail=f"Invalid choice for '{item.get('title', iid)}'.",
                        )
                if qtype == "multiple_choice" and qvar not in ("ranking", "matrix", "legal"):
                    opts = set(item.get("options") or [])
                    if opts and not item.get("otherOption") and not item.get("noneOption"):
                        selected_vals = (
                            [v.strip() for v in val.split(",") if v.strip()]
                            if item.get("multipleSelection")
                            else [val]
                        )
                        if any(sv not in opts for sv in selected_vals):
                            raise HTTPException(
                                status_code=422,
                                detail=f"Invalid option selected for '{item.get('title', iid)}'.",
                            )

        for q in questions:
            qid = q.get("id")
            if qid not in reachable_ids:
                continue
            children = q.get("children") or []
            if children:
                for child in children:
                    validate_single_question(child)
            else:
                validate_single_question(q)

        # Calculate quiz/lead score if any calculation rules exist
        has_calcs = any((q.get("calculations") or []) for q in questions)
        score = 0.0
        if has_calcs:
            for q in questions:
                q_ans = str(answers.get(q.get("id", ""), "") or "").strip()
                for calc in q.get("calculations") or []:
                    if calc.get("answer") == q_ans:
                        try:
                            amt = float(calc.get("amount") or 0)
                            if calc.get("operation") == "subtract":
                                score -= amt
                            else:
                                score += amt
                        except ValueError:
                            pass
            answers["__score"] = str(int(score) if score.is_integer() else round(score, 2))

        response_key = (uuid.uuid5(uuid.NAMESPACE_URL, json.dumps([form["id"], payload.sessionId]))
                        if payload.sessionId else uuid.uuid4())
        resp_id = f"resp-{response_key.hex}"
        now = datetime.now(timezone.utc).isoformat()
        if payload.sessionId:
            conn.execute(
                "DELETE FROM responses WHERE form_id = ? AND session_id = ? AND is_partial = 1",
                (form["id"], payload.sessionId),
            )
        inserted = conn.execute(
            "INSERT INTO responses (id, form_id, answers, submitted_at, is_partial, session_id) VALUES (?, ?, ?, ?, 0, ?) ON CONFLICT(id) DO NOTHING",
            (resp_id, form["id"], json.dumps(answers), now, payload.sessionId or ""),
        )
        if inserted.rowcount > 0:
            sync_response_answers(conn, resp_id, form["id"], answers, now)

        if inserted.rowcount == 0:
            receipt = previous_receipt()
            if receipt:
                conn.commit()
                return receipt
            raise HTTPException(status_code=409, detail="Response identifier conflict")

        # Auto-sync respondent to contacts if an email field/property was submitted
        flat_items: List[Dict[str, Any]] = []
        for q in questions:
            if q.get("children"):
                flat_items.extend(q["children"])
            else:
                flat_items.append(q)

        email_val = ""
        first_name = ""
        last_name = ""
        full_name = ""
        for item in flat_items:
            iid = item.get("id", "")
            val = str(answers.get(iid, "") or "").strip()
            if not val:
                continue
            prop = item.get("contactProperty", "")
            if (prop == "email" or item.get("type") == "email") and not email_val:
                email_val = val
            elif prop == "first_name" and not first_name:
                first_name = val
            elif prop == "last_name" and not last_name:
                last_name = val
            elif item.get("variant") == "contact_info" and not full_name:
                full_name = val

        derived_name = (
            f"{first_name} {last_name}".strip()
            or full_name
            or (email_val.split("@")[0] if email_val else "")
        )
        theme_obj = json.loads(form["theme"]) if form["theme"] else {}
        sync_enabled = theme_obj.get("syncToContacts", True)
        if sync_enabled and email_val and re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email_val):
            existing_contact = conn.execute(
                "SELECT id, name FROM contacts WHERE LOWER(email) = LOWER(?)",
                (email_val,),
            ).fetchone()
            if not existing_contact:
                conn.execute(
                    """
                    INSERT INTO contacts (id, name, email, source, list_name, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        f"contact-{uuid.uuid4().hex[:8]}",
                        derived_name,
                        email_val,
                        "form",
                        form["title"] or "All contacts",
                        now,
                    ),
                )
            elif derived_name and existing_contact["name"] != derived_name:
                conn.execute(
                    "UPDATE contacts SET name = ?, list_name = ? WHERE id = ?",
                    (derived_name, form["title"] or "All contacts", existing_contact["id"]),
                )

        conn.commit()
        _execute_automations_for_trigger(
            conn,
            "form_submission",
            form["id"],
            {
                "event": "form_submission",
                "formId": form["id"],
                "formTitle": form["title"],
                "slug": form["slug"],
                "responseId": resp_id,
                "email": email_val,
                "name": derived_name if email_val else "",
                "answers": answers,
            },
        )
        conn.commit()

        webhook_url = (json.loads(form["theme"]).get("webhookUrl") or "").strip() if form["theme"] else ""
        if webhook_url.startswith(("http://", "https://")):
            wh_payload = json.dumps(
                {
                    "event": "form_response",
                    "formId": form["id"],
                    "slug": form["slug"],
                    "responseId": resp_id,
                    "answers": answers,
                    "submittedAt": now,
                }
            ).encode()

            def _send_webhook(url: str, body: bytes) -> None:
                try:
                    req = urllib.request.Request(
                        url,
                        data=body,
                        headers={"Content-Type": "application/json"},
                        method="POST",
                    )
                    urllib.request.urlopen(req, timeout=5).read()
                except Exception:
                    pass

            threading.Thread(
                target=_send_webhook, args=(webhook_url, wh_payload), daemon=True
            ).start()

        return {
            "id": resp_id,
            "formId": form["id"],
            "submittedAt": now,
            "score": answers.get("__score"),
        }
    finally:
        conn.close()


@app.get("/api/contacts")
def list_contacts():
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM contacts ORDER BY created_at DESC"
        ).fetchall()
        return [
            {
                "id": r["id"],
                "name": r["name"],
                "email": r["email"],
                "source": r["source"],
                "listName": r["list_name"],
                "createdAt": r["created_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


@app.post("/api/contacts", status_code=201)
def create_contact(payload: ContactCreate):
    email_clean = payload.email.strip()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email_clean):
        raise HTTPException(status_code=422, detail="Invalid email address")
    conn = get_connection()
    try:
        existing = conn.execute(
            "SELECT id FROM contacts WHERE LOWER(email) = LOWER(?)",
            (email_clean,),
        ).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="A contact with that email already exists")

        cid = f"contact-{uuid.uuid4().hex[:8]}"
        now = datetime.now(timezone.utc).isoformat()
        name_clean = payload.name.strip() or email_clean.split("@")[0]
        list_clean = payload.listName.strip() or "All contacts"
        conn.execute(
            """
            INSERT INTO contacts (id, name, email, source, list_name, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                cid,
                name_clean,
                email_clean,
                payload.source,
                list_clean,
                now,
            ),
        )
        conn.commit()
        _execute_automations_for_trigger(
            conn,
            "contact_created",
            "",
            {
                "event": "contact_created",
                "contactId": cid,
                "email": email_clean,
                "name": name_clean,
                "listName": list_clean,
            },
        )
        conn.commit()
        return {
            "id": cid,
            "name": name_clean,
            "email": email_clean,
            "source": payload.source,
            "listName": list_clean,
            "createdAt": now,
        }
    finally:
        conn.close()


@app.put("/api/contacts/{contact_id}")
def update_contact(contact_id: str, payload: ContactUpdate):
    conn = get_connection()
    try:
        existing = conn.execute("SELECT * FROM contacts WHERE id = ?", (contact_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Contact not found")

        email_clean = payload.email.strip() if payload.email is not None else existing["email"]
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email_clean):
            raise HTTPException(status_code=422, detail="Invalid email address")

        dup = conn.execute(
            "SELECT id FROM contacts WHERE LOWER(email) = LOWER(?) AND id != ?",
            (email_clean, contact_id),
        ).fetchone()
        if dup:
            raise HTTPException(status_code=409, detail="Another contact already uses that email")

        name_clean = payload.name.strip() if payload.name is not None else existing["name"]
        list_clean = (payload.listName.strip() or "All contacts") if payload.listName is not None else existing["list_name"]

        conn.execute(
            "UPDATE contacts SET name = ?, email = ?, list_name = ? WHERE id = ?",
            (name_clean or email_clean.split("@")[0], email_clean, list_clean, contact_id),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM contacts WHERE id = ?", (contact_id,)).fetchone()
        return {
            "id": row["id"],
            "name": row["name"],
            "email": row["email"],
            "source": row["source"],
            "listName": row["list_name"],
            "createdAt": row["created_at"],
        }
    finally:
        conn.close()


@app.get("/api/contacts/export.csv")
def export_contacts_csv():
    import csv
    import io

    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM contacts ORDER BY created_at DESC").fetchall()
    finally:
        conn.close()

    def safe_csv_cell(value: Any) -> str:
        s = "" if value is None else str(value)
        stripped = s.lstrip()
        if stripped and stripped[0] in ("=", "+", "-", "@", "\t", "\r"):
            return "'" + s
        return s

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["id", "name", "email", "source", "listName", "createdAt"])
    for r in rows:
        writer.writerow(
            [
                safe_csv_cell(r["id"]),
                safe_csv_cell(r["name"]),
                safe_csv_cell(r["email"]),
                safe_csv_cell(r["source"]),
                safe_csv_cell(r["list_name"]),
                safe_csv_cell(r["created_at"]),
            ]
        )
    return Response(
        content=buf.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="contacts.csv"'},
    )


@app.delete("/api/contacts/{contact_id}")
def delete_contact(contact_id: str):
    conn = get_connection()
    try:
        cur = conn.execute("DELETE FROM contacts WHERE id = ?", (contact_id,))
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Contact not found")
        return {"deleted": True, "id": contact_id}
    finally:
        conn.close()


def _execute_single_automation(
    conn: Any, auto_row: Any, context: Dict[str, Any], is_test: bool = False
) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    cfg = json.loads(auto_row["config"] or "{}")
    action = auto_row["action_type"]
    status = "success"
    summary = ""

    if action == "webhook":
        wh_url = str(cfg.get("webhookUrl") or "").strip()
        if wh_url.startswith(("http://", "https://")):
            body = json.dumps(
                {
                    "automationId": auto_row["id"],
                    "automationName": auto_row["name"],
                    "test": is_test,
                    "triggeredAt": now,
                    "context": context,
                }
            ).encode("utf-8")

            def _post_auto_webhook(u: str, b: bytes) -> None:
                try:
                    req = urllib.request.Request(
                        u, data=b, headers={"Content-Type": "application/json"}, method="POST"
                    )
                    urllib.request.urlopen(req, timeout=5).read()
                except Exception:
                    pass

            threading.Thread(target=_post_auto_webhook, args=(wh_url, body), daemon=True).start()
            summary = f"Dispatched webhook POST to {wh_url}"
        else:
            status = "skipped"
            summary = "Webhook URL not configured (skipped)"
    elif action == "add_contact":
        target_list = str(cfg.get("listName") or "Prospect List").strip() or "Prospect List"
        email = str(context.get("email") or "").strip()
        name = str(context.get("name") or "").strip() or "Automation Contact"
        if email and re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
            existing = conn.execute(
                "SELECT id FROM contacts WHERE LOWER(email) = LOWER(?)", (email,)
            ).fetchone()
            if existing:
                conn.execute(
                    "UPDATE contacts SET list_name = ? WHERE id = ?",
                    (target_list, existing["id"]),
                )
                summary = f"Updated {email} to list '{target_list}'"
            else:
                conn.execute(
                    "INSERT INTO contacts (id, name, email, source, list_name, created_at) VALUES (?, ?, ?, 'form', ?, ?)",
                    (f"contact-{uuid.uuid4().hex[:8]}", name, email, target_list, now),
                )
                summary = f"Added {email} to list '{target_list}'"
        else:
            summary = f"Test run ready for list '{target_list}' (no email in payload)"
    elif action == "send_email":
        recipient = str(cfg.get("recipientEmail") or context.get("email") or "respondent").strip()
        summary = f"Logged follow-up email to {recipient} (simulated — no SMTP configured)"
    elif action == "send_sms":
        summary = "Logged SMS follow-up (simulated — no SMS gateway configured)"
    else:
        summary = f"Executed action '{action}'"

    log_id = f"alog-{uuid.uuid4().hex[:8]}"
    conn.execute(
        "INSERT INTO automation_logs (id, automation_id, status, summary, created_at) VALUES (?, ?, ?, ?, ?)",
        (log_id, auto_row["id"], status, summary, now),
    )
    conn.execute(
        "UPDATE automations SET runs = runs + 1, last_run_at = ? WHERE id = ?",
        (now, auto_row["id"]),
    )
    return {
        "id": log_id,
        "status": status,
        "summary": summary,
        "createdAt": now,
    }


def _execute_automations_for_trigger(
    conn: Any, trigger_type: str, form_id: str, context: Dict[str, Any]
) -> None:
    rows = conn.execute(
        """
        SELECT * FROM automations
        WHERE active = 1 AND trigger_type = ?
          AND (form_id = '' OR form_id = ?)
        """,
        (trigger_type, form_id),
    ).fetchall()
    for row in rows:
        _execute_single_automation(conn, row, context, is_test=False)


def _row_to_automation(conn: Any, row: Any) -> Dict[str, Any]:
    form_title = ""
    if row["form_id"]:
        f = conn.execute("SELECT title FROM forms WHERE id = ?", (row["form_id"],)).fetchone()
        if f:
            form_title = f["title"]
    logs = conn.execute(
        "SELECT id, status, summary, created_at FROM automation_logs WHERE automation_id = ? ORDER BY created_at DESC LIMIT 5",
        (row["id"],),
    ).fetchall()
    return {
        "id": row["id"],
        "name": row["name"],
        "triggerType": row["trigger_type"],
        "formId": row["form_id"],
        "formTitle": form_title or "All forms",
        "actionType": row["action_type"],
        "config": json.loads(row["config"] or "{}"),
        "active": bool(row["active"]),
        "runs": row["runs"],
        "lastRunAt": row["last_run_at"],
        "createdAt": row["created_at"],
        "logs": [
            {
                "id": l["id"],
                "status": l["status"],
                "summary": l["summary"],
                "createdAt": l["created_at"],
            }
            for l in logs
        ],
    }


@app.get("/api/automations")
def list_automations():
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM automations ORDER BY created_at DESC").fetchall()
        return [_row_to_automation(conn, r) for r in rows]
    finally:
        conn.close()


@app.post("/api/automations", status_code=201)
def create_automation(payload: AutomationCreate):
    conn = get_connection()
    try:
        aid = f"auto-{uuid.uuid4().hex[:8]}"
        now = datetime.now(timezone.utc).isoformat()
        name = payload.name.strip() or f"{payload.triggerType.replace('_', ' ').title()} -> {payload.actionType}"
        conn.execute(
            """
            INSERT INTO automations (id, name, trigger_type, form_id, action_type, config, active, runs, last_run_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 0, '', ?)
            """,
            (
                aid,
                name,
                payload.triggerType,
                payload.formId.strip(),
                payload.actionType,
                json.dumps(payload.config or {}),
                1 if payload.active else 0,
                now,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM automations WHERE id = ?", (aid,)).fetchone()
        return _row_to_automation(conn, row)
    finally:
        conn.close()


@app.put("/api/automations/{auto_id}")
def update_automation(auto_id: str, payload: AutomationUpdate):
    conn = get_connection()
    try:
        existing = conn.execute("SELECT * FROM automations WHERE id = ?", (auto_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Automation not found")
        name = payload.name.strip() if payload.name is not None else existing["name"]
        trigger_type = payload.triggerType if payload.triggerType is not None else existing["trigger_type"]
        form_id = payload.formId.strip() if payload.formId is not None else existing["form_id"]
        action_type = payload.actionType if payload.actionType is not None else existing["action_type"]
        config = json.dumps(payload.config) if payload.config is not None else existing["config"]
        active = (1 if payload.active else 0) if payload.active is not None else existing["active"]

        conn.execute(
            """
            UPDATE automations
            SET name = ?, trigger_type = ?, form_id = ?, action_type = ?, config = ?, active = ?
            WHERE id = ?
            """,
            (name, trigger_type, form_id, action_type, config, active, auto_id),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM automations WHERE id = ?", (auto_id,)).fetchone()
        return _row_to_automation(conn, row)
    finally:
        conn.close()


@app.post("/api/automations/{auto_id}/run")
def run_automation(auto_id: str):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM automations WHERE id = ?", (auto_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Automation not found")
        log = _execute_single_automation(
            conn,
            row,
            {"event": "manual_test", "formId": row["form_id"]},
            is_test=True,
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM automations WHERE id = ?", (auto_id,)).fetchone()
        return {"automation": _row_to_automation(conn, updated), "log": log}
    finally:
        conn.close()


@app.delete("/api/automations/{auto_id}")
def delete_automation(auto_id: str):
    conn = get_connection()
    try:
        cur = conn.execute("DELETE FROM automations WHERE id = ?", (auto_id,))
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Automation not found")
        return {"deleted": True, "id": auto_id}
    finally:
        conn.close()


@app.get("/api/forms/{form_id}/responses")
def get_form_responses(form_id: str):
    conn = get_connection()
    try:
        form_row = conn.execute("SELECT * FROM forms WHERE id = ?", (form_id,)).fetchone()
        if not form_row:
            raise HTTPException(status_code=404, detail="Form not found")

        rows = conn.execute(
            "SELECT * FROM responses WHERE form_id = ? ORDER BY submitted_at DESC",
            (form_id,),
        ).fetchall()

        responses = [
            {
                "id": r["id"],
                "formId": r["form_id"],
                "answers": json.loads(r["answers"]),
                "submittedAt": r["submitted_at"],
                "isPartial": bool(r["is_partial"]),
            }
            for r in rows
        ]
        completed_responses = [r for r in responses if not r["isPartial"]]

        # Compute drop-off & completion analytics from form_events
        event_rows = conn.execute(
            "SELECT session_id, event_type, question_id, duration_ms FROM form_events WHERE form_id = ?",
            (form_id,),
        ).fetchall()
        view_sessions = {e["session_id"] for e in event_rows if e["event_type"] == "view"}
        complete_events = [e for e in event_rows if e["event_type"] == "complete"]
        partial_count = sum(1 for r in responses if r["isPartial"]) or sum(
            1 for e in event_rows if e["event_type"] == "partial"
        )
        durations = [e["duration_ms"] for e in complete_events if e["duration_ms"] > 0]
        avg_duration_sec = round(sum(durations) / len(durations) / 1000, 1) if durations else 0.0
        total_views = max(len(view_sessions), len(completed_responses))
        completion_rate = (
            round((len(completed_responses) / total_views) * 100)
            if total_views > 0
            else 0
        )
        step_views: Dict[str, set] = {}
        for e in event_rows:
            if e["event_type"] == "step" and e["question_id"]:
                step_views.setdefault(e["question_id"], set()).add(e["session_id"])

        return {
            "form": row_to_form(form_row, len(completed_responses)),
            "responses": responses,
            "analytics": {
                "totalViews": total_views,
                "completedCount": len(completed_responses),
                "completionRate": completion_rate,
                "avgDurationSec": avg_duration_sec,
                "partialCount": partial_count,
                "viewsByQuestion": {k: len(v) for k, v in step_views.items()},
            },
        }
    finally:
        conn.close()


@app.get("/api/analytics/workspace")
def get_workspace_analytics():
    conn = get_connection()
    try:
        form_rows = conn.execute("SELECT id FROM forms").fetchall()
        resp_rows = conn.execute(
            "SELECT id, form_id, submitted_at, is_partial FROM responses ORDER BY submitted_at DESC"
        ).fetchall()
        event_rows = conn.execute(
            "SELECT form_id, session_id, event_type, question_id, duration_ms FROM form_events"
        ).fetchall()

        resp_by_form: Dict[str, List[Dict[str, Any]]] = {r["id"]: [] for r in form_rows}
        for r in resp_rows:
            resp_by_form.setdefault(r["form_id"], []).append(
                {
                    "id": r["id"],
                    "formId": r["form_id"],
                    "answers": {},
                    "submittedAt": r["submitted_at"],
                    "isPartial": bool(r["is_partial"]),
                }
            )

        events_by_form: Dict[str, List[Any]] = {}
        for e in event_rows:
            events_by_form.setdefault(e["form_id"], []).append(e)

        metrics_by_form: Dict[str, Any] = {}
        for fid, responses in resp_by_form.items():
            completed_responses = [r for r in responses if not r["isPartial"]]
            f_events = events_by_form.get(fid, [])
            view_sessions = {e["session_id"] for e in f_events if e["event_type"] == "view"}
            complete_events = [e for e in f_events if e["event_type"] == "complete"]
            partial_count = sum(1 for r in responses if r["isPartial"]) or sum(
                1 for e in f_events if e["event_type"] == "partial"
            )
            durations = [e["duration_ms"] for e in complete_events if e["duration_ms"] > 0]
            avg_duration_sec = (
                round(sum(durations) / len(durations) / 1000, 1) if durations else 0.0
            )
            total_views = max(len(view_sessions), len(completed_responses))
            completion_rate = (
                round((len(completed_responses) / total_views) * 100)
                if total_views > 0
                else 0
            )
            step_views: Dict[str, set] = {}
            for e in f_events:
                if e["event_type"] == "step" and e["question_id"]:
                    step_views.setdefault(e["question_id"], set()).add(e["session_id"])

            metrics_by_form[fid] = {
                "responses": responses,
                "analytics": {
                    "totalViews": total_views,
                    "completedCount": len(completed_responses),
                    "completionRate": completion_rate,
                    "avgDurationSec": avg_duration_sec,
                    "partialCount": partial_count,
                    "viewsByQuestion": {k: len(v) for k, v in step_views.items()},
                },
            }

        return {"metricsByForm": metrics_by_form}
    finally:
        conn.close()


@app.get("/api/forms/{form_id}/responses.csv")
def export_responses_csv(form_id: str):
    import csv
    import io

    data = get_form_responses(form_id)
    form_obj = data["form"]
    flat_qs: List[Dict[str, Any]] = []
    for q in form_obj["questions"]:
        if q.get("children"):
            flat_qs.extend(q["children"])
        else:
            flat_qs.append(q)

    def safe_csv_cell(value: Any) -> str:
        s = "" if value is None else str(value)
        stripped = s.lstrip()
        if stripped and stripped[0] in ("=", "+", "-", "@", "\t", "\r"):
            return "'" + s
        return s

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        ["responseId", "status", "submittedAt", "score", *[safe_csv_cell(q.get("title") or q["id"]) for q in flat_qs]]
    )
    for r in data["responses"]:
        ans = r["answers"]
        writer.writerow(
            [
                safe_csv_cell(r["id"]),
                "partial" if r.get("isPartial") else "completed",
                safe_csv_cell(r["submittedAt"]),
                safe_csv_cell(ans.get("__score", "")),
                *[safe_csv_cell(ans.get(q["id"], "")) for q in flat_qs],
            ]
        )

    slug = re.sub(r"[^a-zA-Z0-9_-]", "-", form_obj.get("slug") or form_id)
    return Response(
        content=buf.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{slug}-responses.csv"'},
    )


# ---------------------------------------------------------------------------
# Model Context Protocol (MCP) Remote Server Endpoints
# ---------------------------------------------------------------------------

MCP_PROTOCOL_VERSION = "2024-11-05"

MCP_TOOLS = [
    {
        "name": "list_forms",
        "description": "List all forms in the Formfield workspace with status and response counts.",
        "inputSchema": {
            "type": "object",
            "properties": {},
            "additionalProperties": False,
        },
    },
    {
        "name": "create_form",
        "description": "Create a new form in the Formfield workspace.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "title": {"type": "string", "description": "Title of the new form"},
                "description": {"type": "string", "description": "Optional description"},
            },
            "required": ["title"],
        },
    },
    {
        "name": "generate_form",
        "description": "Generate a multi-question form from a natural-language prompt.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "prompt": {"type": "string", "description": "Prompt describing the form to build"},
            },
            "required": ["prompt"],
        },
    },
    {
        "name": "get_form_responses",
        "description": "Fetch responses and completion analytics for a given form ID.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "form_id": {"type": "string", "description": "ID of the form (e.g. form-fitco-lead-gen)"},
            },
            "required": ["form_id"],
        },
    },
    {
        "name": "list_contacts",
        "description": "List all contacts stored in the workspace directory.",
        "inputSchema": {
            "type": "object",
            "properties": {},
            "additionalProperties": False,
        },
    },
    {
        "name": "create_contact",
        "description": "Add a new contact to the workspace directory.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "name": {"type": "string", "description": "Full name"},
                "email": {"type": "string", "description": "Email address"},
                "listName": {"type": "string", "description": "Target list name"},
            },
            "required": ["email"],
        },
    },
]


class McpRpcRequest(BaseModel):
    jsonrpc: str = "2.0"
    id: Optional[Any] = None
    method: str
    params: Dict[str, Any] = Field(default_factory=dict)


@app.get("/api/mcp")
def mcp_server_info():
    return {
        "name": "formfield-mcp",
        "version": "1.0.0",
        "protocolVersion": MCP_PROTOCOL_VERSION,
        "status": "ready",
        "transport": "streamable-http",
        "tools": MCP_TOOLS,
    }


@app.post("/api/mcp")
def mcp_rpc_handler(rpc: McpRpcRequest):
    method = rpc.method
    params = rpc.params or {}

    if method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": rpc.id,
            "result": {
                "protocolVersion": MCP_PROTOCOL_VERSION,
                "capabilities": {"tools": {"listChanged": False}},
                "serverInfo": {"name": "formfield-mcp", "version": "1.0.0"},
            },
        }

    if method == "notifications/initialized":
        return {"jsonrpc": "2.0", "id": rpc.id, "result": {}}

    if method == "tools/list":
        return {
            "jsonrpc": "2.0",
            "id": rpc.id,
            "result": {"tools": MCP_TOOLS},
        }

    if method == "tools/call":
        tool_name = params.get("name")
        args = params.get("arguments") or {}
        try:
            if tool_name == "list_forms":
                data = list_forms()
            elif tool_name == "create_form":
                title = str(args.get("title") or "").strip()
                if not title:
                    raise HTTPException(status_code=422, detail="title is required")
                data = create_form(
                    FormCreate(title=title, description=str(args.get("description") or ""))
                )
            elif tool_name == "generate_form":
                prompt = str(args.get("prompt") or "").strip()
                if not prompt:
                    raise HTTPException(status_code=422, detail="prompt is required")
                data = generate_form_from_prompt(PromptGenerateRequest(prompt=prompt))
            elif tool_name == "get_form_responses":
                form_id = str(args.get("form_id") or "").strip()
                if not form_id:
                    raise HTTPException(status_code=422, detail="form_id is required")
                data = get_form_responses(form_id)
            elif tool_name == "list_contacts":
                data = list_contacts()
            elif tool_name == "create_contact":
                email = str(args.get("email") or "").strip()
                if not email:
                    raise HTTPException(status_code=422, detail="email is required")
                data = create_contact(
                    ContactCreate(
                        name=str(args.get("name") or ""),
                        email=email,
                        source="mcp",
                        listName=str(args.get("listName") or "All contacts"),
                    )
                )
            else:
                return {
                    "jsonrpc": "2.0",
                    "id": rpc.id,
                    "error": {"code": -32601, "message": f"Unknown tool: {tool_name}"},
                }

            return {
                "jsonrpc": "2.0",
                "id": rpc.id,
                "result": {
                    "content": [{"type": "text", "text": json.dumps(data, indent=2)}],
                    "structuredContent": data,
                    "isError": False,
                },
            }
        except HTTPException as exc:
            return {
                "jsonrpc": "2.0",
                "id": rpc.id,
                "result": {
                    "content": [{"type": "text", "text": str(exc.detail)}],
                    "isError": True,
                },
            }

    return {
        "jsonrpc": "2.0",
        "id": rpc.id,
        "error": {"code": -32601, "message": f"Method not found: {method}"},
    }


# ---------------------------------------------------------------------------
# Landing Pages Endpoints
# ---------------------------------------------------------------------------


class PageCreate(BaseModel):
    title: str = "Untitled Page"
    slug: Optional[str] = None
    headline: str = ""
    subheadline: str = ""
    ctaLabel: str = "Get started"
    embeddedFormId: str = ""
    themePreset: Literal["plum", "olive", "midnight", "paper"] = "plum"
    heroLayout: Literal["split", "centered", "banner"] = "split"
    accentColor: str = "#3C323F"
    bgColor: str = "#FAF9FB"
    highlights: List[str] = Field(default_factory=list)


class PageUpdate(BaseModel):
    title: Optional[str] = None
    slug: Optional[str] = None
    headline: Optional[str] = None
    subheadline: Optional[str] = None
    ctaLabel: Optional[str] = None
    embeddedFormId: Optional[str] = None
    themePreset: Optional[Literal["plum", "olive", "midnight", "paper"]] = None
    heroLayout: Optional[Literal["split", "centered", "banner"]] = None
    accentColor: Optional[str] = None
    bgColor: Optional[str] = None
    highlights: Optional[List[str]] = None
    status: Optional[Literal["draft", "published"]] = None


def _row_to_page(conn: Any, row: Any) -> Dict[str, Any]:
    form_title = ""
    form_slug = ""
    if row["embedded_form_id"]:
        f = conn.execute(
            "SELECT title, slug FROM forms WHERE id = ?",
            (row["embedded_form_id"],),
        ).fetchone()
        if f:
            form_title = f["title"]
            form_slug = f["slug"]
    return {
        "id": row["id"],
        "title": row["title"],
        "slug": row["slug"],
        "headline": row["headline"],
        "subheadline": row["subheadline"],
        "ctaLabel": row["cta_label"],
        "embeddedFormId": row["embedded_form_id"],
        "embeddedFormTitle": form_title or "No form linked",
        "embeddedFormSlug": form_slug,
        "themePreset": row["theme_preset"],
        "heroLayout": row["hero_layout"],
        "accentColor": row["accent_color"],
        "bgColor": row["bg_color"],
        "highlights": json.loads(row["highlights"] or "[]"),
        "status": row["status"],
        "views": row["views"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


@app.get("/api/pages")
def list_pages():
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM pages ORDER BY updated_at DESC").fetchall()
        return [_row_to_page(conn, r) for r in rows]
    finally:
        conn.close()


@app.post("/api/pages", status_code=201)
def create_page(payload: PageCreate):
    conn = get_connection()
    try:
        pid = f"page-{uuid.uuid4().hex[:8]}"
        now = datetime.now(timezone.utc).isoformat()
        title = payload.title.strip() or "Untitled Page"
        base_slug = slugify(payload.slug or title)
        slug = f"{base_slug}-{uuid.uuid4().hex[:4]}"
        highlights = payload.highlights or [
            "Mobile-responsive conversational form",
            "Instant CRM & contact syncing",
            "Real-time analytics & conversion tracking",
        ]
        conn.execute(
            """
            INSERT INTO pages (
                id, title, slug, headline, subheadline, cta_label, embedded_form_id,
                theme_preset, hero_layout, accent_color, bg_color, highlights,
                status, views, created_at, updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 0, ?, ?)
            """,
            (
                pid,
                title,
                slug,
                payload.headline.strip() or f"Discover {title}",
                payload.subheadline.strip()
                or "Share your details below and get matched in under 60 seconds.",
                payload.ctaLabel.strip() or "Get started",
                payload.embeddedFormId.strip(),
                payload.themePreset,
                payload.heroLayout,
                payload.accentColor,
                payload.bgColor,
                json.dumps(highlights),
                now,
                now,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM pages WHERE id = ?", (pid,)).fetchone()
        return _row_to_page(conn, row)
    finally:
        conn.close()


@app.put("/api/pages/{page_id}")
def update_page(page_id: str, payload: PageUpdate):
    conn = get_connection()
    try:
        existing = conn.execute("SELECT * FROM pages WHERE id = ?", (page_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Page not found")
        now = datetime.now(timezone.utc).isoformat()
        title = payload.title.strip() if payload.title is not None else existing["title"]
        slug = slugify(payload.slug) if payload.slug is not None else existing["slug"]
        headline = payload.headline.strip() if payload.headline is not None else existing["headline"]
        subheadline = payload.subheadline.strip() if payload.subheadline is not None else existing["subheadline"]
        cta_label = payload.ctaLabel.strip() if payload.ctaLabel is not None else existing["cta_label"]
        embedded_form_id = payload.embeddedFormId.strip() if payload.embeddedFormId is not None else existing["embedded_form_id"]
        theme_preset = payload.themePreset if payload.themePreset is not None else existing["theme_preset"]
        hero_layout = payload.heroLayout if payload.heroLayout is not None else existing["hero_layout"]
        accent_color = payload.accentColor if payload.accentColor is not None else existing["accent_color"]
        bg_color = payload.bgColor if payload.bgColor is not None else existing["bg_color"]
        highlights = json.dumps(payload.highlights) if payload.highlights is not None else existing["highlights"]
        status = payload.status if payload.status is not None else existing["status"]

        try:
            conn.execute(
                """
                UPDATE pages
                SET title = ?, slug = ?, headline = ?, subheadline = ?, cta_label = ?,
                    embedded_form_id = ?, theme_preset = ?, hero_layout = ?,
                    accent_color = ?, bg_color = ?, highlights = ?, status = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    title, slug, headline, subheadline, cta_label,
                    embedded_form_id, theme_preset, hero_layout,
                    accent_color, bg_color, highlights, status, now, page_id,
                ),
            )
            conn.commit()
        except (sqlite3.IntegrityError, LibSQLIntegrityError):
            raise HTTPException(status_code=409, detail="A page with that slug already exists")
        row = conn.execute("SELECT * FROM pages WHERE id = ?", (page_id,)).fetchone()
        return _row_to_page(conn, row)
    finally:
        conn.close()


@app.delete("/api/pages/{page_id}")
def delete_page(page_id: str):
    conn = get_connection()
    try:
        cur = conn.execute("DELETE FROM pages WHERE id = ?", (page_id,))
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Page not found")
        return {"deleted": True, "id": page_id}
    finally:
        conn.close()


@app.get("/api/public/pages/{slug}")
def get_public_page(slug: str):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM pages WHERE slug = ?", (slug,)).fetchone()
        if not row or row["status"] != "published":
            raise HTTPException(status_code=404, detail="Page not found")
        conn.execute("UPDATE pages SET views = views + 1 WHERE id = ?", (row["id"],))
        conn.commit()
        refreshed = conn.execute("SELECT * FROM pages WHERE id = ?", (row["id"],)).fetchone()
        page_obj = _row_to_page(conn, refreshed)
        embedded_form = None
        if refreshed["embedded_form_id"]:
            f_row = conn.execute(
                "SELECT * FROM forms WHERE id = ?", (refreshed["embedded_form_id"],)
            ).fetchone()
            if f_row:
                embedded_form = row_to_form(f_row, 0)
        page_obj["embeddedForm"] = embedded_form
        return page_obj
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Workspace Team Invitations Endpoints
# ---------------------------------------------------------------------------


class WorkspaceInviteCreate(BaseModel):
    email: str
    role: Literal["admin", "editor", "viewer"] = "editor"
    workspaceName: str = "My workspace"


@app.get("/api/workspace/invites")
def list_workspace_invites():
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM workspace_invites ORDER BY created_at DESC"
        ).fetchall()
        return [
            {
                "id": r["id"],
                "workspaceName": r["workspace_name"],
                "email": r["email"],
                "role": r["role"],
                "status": r["status"],
                "token": r["token"],
                "createdAt": r["created_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


@app.post("/api/workspace/invites", status_code=201)
def create_workspace_invite(payload: WorkspaceInviteCreate):
    email_clean = payload.email.strip()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email_clean):
        raise HTTPException(status_code=422, detail="Please enter a valid email address")
    ws_name = payload.workspaceName.strip() or "My workspace"
    conn = get_connection()
    try:
        existing = conn.execute(
            "SELECT id FROM workspace_invites WHERE LOWER(email) = LOWER(?) AND workspace_name = ?",
            (email_clean, ws_name),
        ).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="This email has already been invited to this workspace")

        iid = f"inv-{uuid.uuid4().hex[:8]}"
        token = uuid.uuid4().hex[:16]
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            INSERT INTO workspace_invites (id, workspace_name, email, role, status, token, created_at)
            VALUES (?, ?, ?, ?, 'pending', ?, ?)
            """,
            (iid, ws_name, email_clean, payload.role, token, now),
        )
        conn.commit()
        return {
            "id": iid,
            "workspaceName": ws_name,
            "email": email_clean,
            "role": payload.role,
            "status": "pending",
            "token": token,
            "createdAt": now,
        }
    finally:
        conn.close()


@app.delete("/api/workspace/invites/{invite_id}")
def delete_workspace_invite(invite_id: str):
    conn = get_connection()
    try:
        cur = conn.execute("DELETE FROM workspace_invites WHERE id = ?", (invite_id,))
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Invitation not found")
        return {"deleted": True, "id": invite_id}
    finally:
        conn.close()
