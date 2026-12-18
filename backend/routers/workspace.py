from __future__ import annotations

import csv
import io
import json
import re
import uuid
import xml.etree.ElementTree as ET
import zipfile
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response

from ai_engine import copilot_edit_form, generate_form_spec
from database import get_connection
from routers.contacts import create_contact, list_contacts
from routers.forms import create_form, get_form_responses, list_forms
from schemas import (
    AIChatRequest,
    AICopilotRequest,
    ContactCreate,
    FormCreate,
    FormTheme,
    McpRpcRequest,
    PromptGenerateRequest,
    QuestionItem,
    WorkspaceInviteCreate,
)
from storage import (
    ALLOWED_MEDIA_EXTENSIONS,
    fetch_remote_bytes,
    get_uploads_dir,
    save_media_upload,
)

router = APIRouter(tags=["workspace"])

MEDIA_DIR = get_uploads_dir() / "media"
MEDIA_DIR.mkdir(parents=True, exist_ok=True)


@router.post("/api/forms/generate", status_code=201)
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


@router.post("/api/ai/chat")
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


@router.post("/api/ai/copilot")
def ai_builder_copilot(payload: AICopilotRequest):
    cmd = payload.command.strip()
    if not cmd:
        raise HTTPException(status_code=400, detail="Command cannot be empty")
    return copilot_edit_form(cmd, payload.questions, payload.theme)


def _infer_question_from_line(raw_line: str, idx: int, explicit_type: str = "", explicit_opts: list[str] | None = None, explicit_req: bool | None = None) -> dict:
    clean = re.sub(r"^\s*(?:Q?\d+[\.\)\:\-]\s*|[-*•]\s*)", "", raw_line).strip()
    required = explicit_req if explicit_req is not None else ("*" in clean or "(required)" in clean.lower())
    clean = re.sub(r"\s*\(required\)\s*", " ", clean, flags=re.IGNORECASE).replace("*", "").strip()

    options = list(explicit_opts or [])
    if not options:
        opt_match = re.search(r"\(([^)]{3,120})\)\s*$", clean)
        if opt_match and ("," in opt_match.group(1) or "/" in opt_match.group(1)):
            sep = "/" if "/" in opt_match.group(1) and "," not in opt_match.group(1) else ","
            options = [o.strip() for o in opt_match.group(1).split(sep) if o.strip()]
            clean = clean[: opt_match.start()].strip()

    lower = clean.lower()
    allowed = {"short_text", "long_text", "multiple_choice", "email", "number", "rating", "yes_no", "date"}
    if explicit_type in allowed:
        qtype = explicit_type
    elif options:
        qtype = "multiple_choice"
    elif "email" in lower:
        qtype = "email"
    elif any(k in lower for k in ("rate", "rating", "1 to 5", "1-5", "scale", "nps", "satisfied")):
        qtype = "rating"
    elif any(k in lower for k in ("yes/no", "yes or no", "do you agree", "are you", "have you", "would you like")):
        qtype = "yes_no"
        options = ["Yes", "No"]
    elif any(k in lower for k in ("how many", "age", "budget", "number", "salary", "years of experience")):
        qtype = "number"
    elif any(k in lower for k in ("date", "birthday", "when did", "start date")):
        qtype = "date"
    elif any(k in lower for k in ("describe", "explain", "feedback", "comments", "why", "elaborate", "tell us about")):
        qtype = "long_text"
    elif any(k in lower for k in ("which", "select", "choose", "preferred", "role", "department")):
        qtype = "multiple_choice"
        options = ["Option A", "Option B", "Option C"]
    qtype = "short_text"
    qvar = ""
    if explicit_type in allowed:
        qtype = explicit_type
    elif options:
        qtype = "multiple_choice"
    elif "email" in lower:
        qtype = "email"
    elif "phone" in lower or "mobile" in lower:
        qtype = "short_text"
        qvar = "phone"
    elif "website" in lower or "portfolio" in lower or "linkedin" in lower or "url" in lower:
        qtype = "short_text"
        qvar = "website"
    elif any(k in lower for k in ("rate", "rating", "1 to 5", "1-5", "scale", "nps", "satisfied")):
        qtype = "rating"
    elif any(k in lower for k in ("yes/no", "yes or no", "do you agree", "are you", "have you", "would you like")):
        qtype = "yes_no"
        options = ["Yes", "No"]
    elif any(k in lower for k in ("how many", "age", "budget", "number", "salary", "years of experience")):
        qtype = "number"
    elif any(k in lower for k in ("date", "birthday", "when did", "start date")):
        qtype = "date"
    elif any(k in lower for k in ("describe", "explain", "feedback", "comments", "why", "elaborate", "tell us about")):
        qtype = "long_text"
    elif any(k in lower for k in ("which", "select", "choose", "preferred", "role", "department")):
        qtype = "multiple_choice"
        options = ["Option A", "Option B", "Option C"]

    return {
        "id": f"q-{uuid.uuid4().hex[:8]}",
        "type": qtype,
        "variant": qvar,
        "title": clean or f"Question {idx + 1}",
        "description": "",
        "required": required,
        "options": options,
        "multipleSelection": False,
        "randomize": False,
        "otherOption": False,
        "noneOption": False,
        "verticalAlignment": True,
        "mediaUrl": "",
        "scaleMin": 1 if qtype == "rating" else None,
        "scaleMax": 5 if qtype == "rating" else None,
    }


_QUESTION_VERB_PREFIXES = (
    "what", "which", "who", "whom", "whose", "when", "where", "why", "how",
    "do ", "does ", "did ", "are ", "is ", "was ", "were ", "can ", "could ",
    "will ", "would ", "should ", "have ", "has ", "had ", "rate ", "describe ",
    "explain ", "tell ", "share ", "enter ", "provide ", "select ", "choose ",
    "upload ", "list ", "specify ", "please enter", "please provide",
    "please select", "please describe", "please share", "your ",
)

_NON_QUESTION_PATTERNS = (
    "please answer the following",
    "questions marked",
    "are required",
    "instructions:",
    "note:",
    "page ",
    "thank you for",
    "survey",
    "questionnaire",
    "formfield",
)


def _is_likely_question(line: str) -> bool:
    s = line.strip()
    if len(s) < 4:
        return False
    lower = s.lower()
    if any(pat in lower for pat in _NON_QUESTION_PATTERNS) and not s.endswith("?"):
        return False
    if re.match(r"^\s*(?:Q?\d+[\.\)\:]\s*)", s):
        return True
    if s.endswith("?") or "*" in s or "(required)" in lower:
        return True
    if any(lower.startswith(p) for p in _QUESTION_VERB_PREFIXES):
        return True
    return False


def _parse_document_questions(raw_text: str) -> tuple[str, list[dict]]:
    questions: list[dict] = []
    titles: list[str] = []

    for raw_line in raw_text.splitlines():
        s = raw_line.strip()
        if not s or len(s) < 3 or not any(ch.isalpha() for ch in s):
            continue

        # Attach "Options: ..." / "Choices: ..." to previous question
        opt_line = re.match(r"^(?:options|choices)\s*:\s*(.+)$", s, flags=re.IGNORECASE)
        if opt_line and questions:
            opts = [o.strip() for o in re.split(r"[,|;]", opt_line.group(1)) if o.strip()]
            if opts:
                questions[-1]["type"] = "multiple_choice"
                questions[-1]["options"] = opts
            continue

        # Attach "Rating: ..." / "Scale: ..." to previous question
        scale_line = re.match(r"^(?:rating|scale)\s*:\s*(.+)$", s, flags=re.IGNORECASE)
        if scale_line and questions:
            nums = [int(n) for n in re.findall(r"\b\d+\b", scale_line.group(1))]
            questions[-1]["type"] = "rating"
            questions[-1]["options"] = []
            questions[-1]["scaleMin"] = nums[0] if len(nums) >= 1 else 1
            questions[-1]["scaleMax"] = nums[-1] if len(nums) >= 2 else 5
            labels = re.findall(r"\(([^)]+)\)", scale_line.group(1))
            if len(labels) >= 1:
                questions[-1]["leftLabel"] = labels[0].strip()
            if len(labels) >= 2:
                questions[-1]["rightLabel"] = labels[-1].strip()
            continue

        # Attach "Description: ..." / "Hint: ..." to previous question
        desc_line = re.match(r"^(?:description|help|hint)\s*:\s*(.+)$", s, flags=re.IGNORECASE)
        if desc_line and questions:
            questions[-1]["description"] = desc_line.group(1).strip()
            continue

        if not _is_likely_question(s):
            continue

        q_obj = _infer_question_from_line(s, len(questions))
        questions.append(q_obj)
        titles.append(q_obj["title"])
        if len(questions) >= 40:
            break

    # Fallback: if strict filter found nothing, keep non-empty lines as questions
    if not questions:
        fallback_lines = [
            ln.strip()
            for ln in raw_text.splitlines()
            if len(ln.strip()) >= 4 and any(ch.isalpha() for ch in ln)
        ][:40]
        questions = [_infer_question_from_line(ln, idx) for idx, ln in enumerate(fallback_lines)]
        titles = [q["title"] for q in questions]

    return "\n".join(titles), questions


def _extract_text_from_uploaded_file(filename: str, content: bytes) -> tuple[str, list[dict]]:
    ext = Path(filename).suffix.lower()

    if ext == ".json":
        try:
            parsed = json.loads(content.decode("utf-8", errors="replace"))
            items = parsed.get("questions", parsed) if isinstance(parsed, dict) else parsed
            if isinstance(items, list):
                qs = []
                lines = []
                for idx, item in enumerate(items[:40]):
                    if isinstance(item, str) and item.strip():
                        lines.append(item.strip())
                        qs.append(_infer_question_from_line(item.strip(), idx))
                    elif isinstance(item, dict) and str(item.get("title") or item.get("question") or "").strip():
                        t = str(item.get("title") or item.get("question")).strip()
                        lines.append(t)
                        opts = item.get("options") if isinstance(item.get("options"), list) else []
                        qs.append(
                            _infer_question_from_line(
                                t,
                                idx,
                                explicit_type=str(item.get("type") or ""),
                                explicit_opts=[str(o) for o in opts],
                                explicit_req=bool(item.get("required")) if "required" in item else None,
                            )
                        )
                return "\n".join(lines), qs
        except Exception:
            pass

    if ext == ".csv":
        text = content.decode("utf-8-sig", errors="replace")
        reader = csv.reader(io.StringIO(text))
        rows = [r for r in reader if any(c.strip() for c in r)]
        if rows:
            header = [c.strip().lower() for c in rows[0]]
            has_header = any(h in ("question", "title", "prompt", "text") for h in header)
            data_rows = rows[1:] if has_header else rows
            q_col = next((i for i, h in enumerate(header) if h in ("question", "title", "prompt", "text")), 0) if has_header else 0
            type_col = next((i for i, h in enumerate(header) if h == "type"), None) if has_header else None
            opt_col = next((i for i, h in enumerate(header) if h in ("options", "choices")), None) if has_header else None
            req_col = next((i for i, h in enumerate(header) if h == "required"), None) if has_header else None

            qs = []
            lines = []
            for idx, r in enumerate(data_rows[:40]):
                if q_col >= len(r) or not r[q_col].strip():
                    continue
                q_title = r[q_col].strip()
                lines.append(q_title)
                exp_type = r[type_col].strip().lower() if type_col is not None and type_col < len(r) else ""
                exp_opts = (
                    [o.strip() for o in re.split(r"[|;,]", r[opt_col]) if o.strip()]
                    if opt_col is not None and opt_col < len(r) and r[opt_col].strip()
                    else []
                )
                exp_req = (
                    r[req_col].strip().lower() in ("true", "1", "yes", "required")
                    if req_col is not None and req_col < len(r) and r[req_col].strip()
                    else None
                )
                qs.append(_infer_question_from_line(q_title, idx, exp_type, exp_opts, exp_req))
            if qs:
                return "\n".join(lines), qs

    if ext == ".docx":
        try:
            with zipfile.ZipFile(io.BytesIO(content)) as zf:
                xml_bytes = zf.read("word/document.xml")
            root = ET.fromstring(xml_bytes)
            ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
            paras = []
            for p in root.findall(".//w:p", ns):
                texts = [t.text for t in p.findall(".//w:t", ns) if t.text]
                joined = "".join(texts).strip()
                if joined:
                    paras.append(joined)
            raw_text = "\n".join(paras)
        except Exception:
            raw_text = content.decode("utf-8", errors="ignore")
    elif ext == ".pdf":
        raw_text = ""
        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(content))
            page_texts = []
            for page in reader.pages:
                txt = page.extract_text() or ""
                if txt.strip():
                    page_texts.append(txt)
            raw_text = "\n".join(page_texts)
        except Exception:
            raw_text = ""

        if not raw_text.strip():
            import zlib

            extracted_streams: list[str] = []
            for stream_match in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", content, re.DOTALL):
                raw_stream = stream_match.group(1)
                for candidate in (raw_stream,):
                    try:
                        decompressed = zlib.decompress(candidate).decode("latin-1", errors="ignore")
                    except Exception:
                        decompressed = candidate.decode("latin-1", errors="ignore")
                    for lit in re.findall(r"\(([^()\\]{3,200})\)", decompressed):
                        s = re.sub(r"[^\x20-\x7E]", " ", lit).strip()
                        if len(s) >= 4 and any(ch.isalpha() for ch in s):
                            extracted_streams.append(s)
            raw_text = "\n".join(extracted_streams)
    elif ext == ".doc":
        raw_text = "\n".join(re.findall(r"[A-Za-z0-9][A-Za-z0-9 ,.;:?!'\"()\-/@]{4,}", content.decode("latin-1", errors="ignore")))
    else:
        raw_text = content.decode("utf-8-sig", errors="replace")

    return _parse_document_questions(raw_text)


@router.post("/api/forms/import-file")
async def import_questions_from_file(file: UploadFile = File(...)):
    orig_name = Path(file.filename or "questions.txt").name
    ext = Path(orig_name).suffix.lower()
    allowed = {".txt", ".md", ".csv", ".json", ".pdf", ".doc", ".docx"}
    if ext not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext or 'unknown'}'. Upload CSV, PDF, DOC, DOCX, TXT, MD, or JSON.",
        )

    size_limit = 5 * 1024 * 1024
    content = await file.read(size_limit + 1)
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(content) > size_limit:
        raise HTTPException(status_code=413, detail="File exceeds 5 MB limit")

    extracted_text, questions = _extract_text_from_uploaded_file(orig_name, content)
    if not questions:
        raise HTTPException(
            status_code=422,
            detail="Could not extract readable questions from this file. Try a text-based PDF, DOCX, CSV, or TXT file.",
        )

    stem = Path(orig_name).stem.replace("_", " ").replace("-", " ").strip()
    return {
        "fileName": orig_name,
        "title": stem.title() if stem else "Imported Form",
        "extractedText": extracted_text,
        "questions": questions,
    }


@router.post("/api/media/upload")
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


@router.get("/api/media")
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


@router.get("/api/media/{filename}")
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


@router.get("/api/mcp")
def mcp_server_info():
    return {
        "name": "formfield-mcp",
        "version": "1.0.0",
        "protocolVersion": MCP_PROTOCOL_VERSION,
        "status": "ready",
        "transport": "streamable-http",
        "tools": MCP_TOOLS,
    }


@router.post("/api/mcp")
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


@router.get("/api/workspace/invites")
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


@router.post("/api/workspace/invites", status_code=201)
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


@router.delete("/api/workspace/invites/{invite_id}")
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
