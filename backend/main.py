import json
import re
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from database import get_connection, init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Typeform Clone API",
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
    multipleSelection: bool = False
    randomize: bool = False
    otherOption: bool = False
    noneOption: bool = False
    verticalAlignment: bool = True
    mediaUrl: str = ""
    variant: str = ""
    logicRules: List[Dict[str, str]] = Field(default_factory=list)


class WelcomeScreen(BaseModel):
    enabled: bool = False
    title: str = "Welcome to our form"
    description: str = "Takes about 1 minute to complete."
    buttonText: str = "Start"
    imageUrl: str = ""


class EndingScreen(BaseModel):
    enabled: bool = True
    title: str = "Thanks for completing this form!"
    description: str = "Your response has been saved."
    buttonText: str = "Submit another"
    buttonUrl: str = ""


class FormTheme(BaseModel):
    background: str = "#FFFFFF"
    textColor: str = "#29252B"
    accentColor: str = "#3C323F"
    buttonTextColor: str = "#FFFFFF"
    fontFamily: str = "Plus Jakarta Sans"
    backgroundImage: str = ""
    welcomeScreen: Optional[WelcomeScreen] = None
    endingScreen: Optional[EndingScreen] = None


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


class ContactCreate(BaseModel):
    name: str = "Demo Contact"
    email: str
    source: Literal["manual", "imported"] = "manual"
    listName: str = "All contacts"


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


@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/forms")
def list_forms():
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT f.*, COUNT(r.id) as resp_count
            FROM forms f
            LEFT JOIN responses r ON r.form_id = f.id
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
        conn.commit()
        row = conn.execute("SELECT * FROM forms WHERE id = ?", (form_id,)).fetchone()
        return row_to_form(row, 0)
    finally:
        conn.close()


@app.post("/api/forms/generate", status_code=201)
def generate_form_from_prompt(payload: PromptGenerateRequest):
    prompt_text = payload.prompt.strip()
    if not prompt_text:
        raise HTTPException(status_code=400, detail="Prompt cannot be empty")

    lower = prompt_text.lower()
    if "fitco" in lower or "fitness" in lower or "hiit" in lower or "lead" in lower:
        title = "Lead Generation Form"
        description = f"Generated from prompt: {prompt_text}"
        questions = [
            QuestionItem(
                id="q1",
                type="multiple_choice",
                title="Which program are you most interested in?",
                description="Select one to personalize your experience.",
                required=True,
                options=["Yoga", "Strength", "HIIT", "Personal Training"],
            ),
            QuestionItem(
                id="q2",
                type="short_text",
                title="What is your full name?",
                description="",
                required=True,
                options=[],
            ),
            QuestionItem(
                id="q3",
                type="email",
                title="What is your work or personal email?",
                description="We'll send your custom plan right away.",
                required=True,
                options=[],
            ),
        ]
    elif "feedback" in lower or "survey" in lower or "nps" in lower:
        title = "Customer Feedback Survey"
        description = f"Generated from prompt: {prompt_text}"
        questions = [
            QuestionItem(
                id="q1",
                type="rating",
                title="How satisfied are you with your experience so far?",
                description="1 = Needs improvement, 5 = Outstanding",
                required=True,
                options=["1", "2", "3", "4", "5"],
            ),
            QuestionItem(
                id="q2",
                type="multiple_choice",
                title="What should we focus on next?",
                description="",
                required=True,
                options=["Performance", "Integrations", "Templates", "Analytics"],
            ),
            QuestionItem(
                id="q3",
                type="short_text",
                title="Any additional thoughts to share?",
                description="",
                required=False,
                options=[],
            ),
        ]
    else:
        title = prompt_text[:52] + ("..." if len(prompt_text) > 52 else "")
        description = f"Generated from prompt: {prompt_text}"
        questions = [
            QuestionItem(
                id="q1",
                type="short_text",
                title="Tell us a bit about your goals",
                description="Share what you're looking to accomplish.",
                required=True,
                options=[],
            ),
            QuestionItem(
                id="q2",
                type="multiple_choice",
                title="Which option best describes your team size?",
                description="",
                required=True,
                options=["Just me", "2–10 people", "11–50 people", "50+ people"],
            ),
            QuestionItem(
                id="q3",
                type="email",
                title="Where should we send your summary?",
                description="",
                required=True,
                options=[],
            ),
        ]

    return create_form(
        FormCreate(
            title=title,
            description=description,
            theme=FormTheme(),
            questions=questions,
        )
    )


@app.get("/api/forms/{form_id}")
def get_form(form_id: str):
    conn = get_connection()
    try:
        row = conn.execute(
            """
            SELECT f.*, COUNT(r.id) as resp_count
            FROM forms f
            LEFT JOIN responses r ON r.form_id = f.id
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

        conn.execute(
            """
            UPDATE forms
            SET title = ?, description = ?, slug = ?, theme = ?, status = ?, questions = ?, updated_at = ?
            WHERE id = ?
            """,
            (title, description, slug, theme, status, questions, now, form_id),
        )
        conn.commit()
        row = conn.execute(
            """
            SELECT f.*, COUNT(r.id) as resp_count
            FROM forms f
            LEFT JOIN responses r ON r.form_id = f.id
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
    return update_form(form_id, FormUpdate(status="published"))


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
                existing["questions"],
                now,
                now,
            ),
        )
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
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Form not found")
        return {"deleted": True, "id": form_id}
    finally:
        conn.close()


@app.get("/api/public/forms/{slug}")
def get_public_form(slug: str):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM forms WHERE slug = ?", (slug,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Form not found")
        if row["status"] != "published":
            raise HTTPException(status_code=404, detail="Form is not published")
        return row_to_form(row, 0)
    finally:
        conn.close()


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
        qid = q.get("id")
        if qid:
            reachable.add(qid)
        val = str(answers.get(qid, "") or "").strip()
        jumped = False
        for rule in q.get("logicRules") or []:
            if rule.get("answer") and rule.get("answer") == val:
                target = rule.get("jumpToQuestionId")
                if target == "__END__":
                    return reachable
                if target in id_to_idx:
                    idx = id_to_idx[target]
                    jumped = True
                    break
        if not jumped:
            idx += 1
    return reachable


@app.post("/api/public/forms/{slug}/responses", status_code=201)
def submit_response(slug: str, payload: ResponseSubmit):
    conn = get_connection()
    try:
        form = conn.execute("SELECT * FROM forms WHERE slug = ?", (slug,)).fetchone()
        if not form:
            raise HTTPException(status_code=404, detail="Form not found")
        if form["status"] != "published":
            raise HTTPException(status_code=404, detail="Form is not published")

        questions = json.loads(form["questions"])
        answers = payload.answers or {}
        reachable_ids = get_reachable_question_ids(questions, answers)
        for q in questions:
            qid = q.get("id")
            if qid not in reachable_ids:
                continue
            val = str(answers.get(qid, "") or "").strip()
            if q.get("required") and not val:
                raise HTTPException(
                    status_code=422,
                    detail=f"Question '{q.get('title', qid)}' is required.",
                )
            if val:
                qtype = q.get("type")
                if qtype == "email" and not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", val):
                    raise HTTPException(
                        status_code=422,
                        detail=f"Invalid email address for '{q.get('title', qid)}'.",
                    )
                if qtype in ("number", "rating"):
                    try:
                        float(val)
                    except ValueError:
                        raise HTTPException(
                            status_code=422,
                            detail=f"Numeric value required for '{q.get('title', qid)}'.",
                        )

        resp_id = f"resp-{uuid.uuid4().hex[:8]}"
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            "INSERT INTO responses (id, form_id, answers, submitted_at) VALUES (?, ?, ?, ?)",
            (resp_id, form["id"], json.dumps(answers), now),
        )
        conn.commit()
        return {"id": resp_id, "formId": form["id"], "submittedAt": now}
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
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", payload.email.strip()):
        raise HTTPException(status_code=422, detail="Invalid email address")
    conn = get_connection()
    try:
        cid = f"contact-{uuid.uuid4().hex[:8]}"
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            INSERT INTO contacts (id, name, email, source, list_name, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                cid,
                payload.name.strip() or "Demo Contact",
                payload.email.strip(),
                payload.source,
                payload.listName.strip() or "All contacts",
                now,
            ),
        )
        conn.commit()
        return {
            "id": cid,
            "name": payload.name.strip() or "Demo Contact",
            "email": payload.email.strip(),
            "source": payload.source,
            "listName": payload.listName.strip() or "All contacts",
            "createdAt": now,
        }
    finally:
        conn.close()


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
            }
            for r in rows
        ]
        return {
            "form": row_to_form(form_row, len(responses)),
            "responses": responses,
        }
    finally:
        conn.close()
