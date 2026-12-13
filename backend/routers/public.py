import json
import math
import re
import threading
import urllib.request
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response

from database import get_connection, sync_response_answers
from schemas import FormEventRequest, ResponseSubmit
from services.helpers import (
    check_form_open,
    execute_automations_for_trigger,
    get_reachable_question_ids,
    row_to_form,
)
from storage import (
    BLOCKED_RESPONSE_EXTENSIONS,
    fetch_cloudinary_authenticated_bytes,
    get_uploads_dir,
    save_response_upload,
)

router = APIRouter(tags=["public"])


@router.get("/api/public/forms/{slug}")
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


@router.post("/api/public/forms/{slug}/upload")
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


@router.get("/api/uploads/{form_id}/{filename}")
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


@router.post("/api/public/forms/{slug}/events", status_code=201)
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


@router.post("/api/public/forms/{slug}/partial", status_code=201)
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


@router.post("/api/public/forms/{slug}/responses", status_code=201)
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
                return {
                    "id": existing["id"],
                    "formId": form["id"],
                    "submittedAt": existing["submitted_at"],
                    "score": json.loads(existing["answers"]).get("__score"),
                }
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

        response_key = (
            uuid.uuid5(uuid.NAMESPACE_URL, json.dumps([form["id"], payload.sessionId]))
            if payload.sessionId
            else uuid.uuid4()
        )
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
        execute_automations_for_trigger(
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
