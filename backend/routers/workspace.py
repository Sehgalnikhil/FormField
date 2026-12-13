import json
import re
import uuid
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
