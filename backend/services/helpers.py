import json
import re
import threading
import urllib.request
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List

from fastapi import HTTPException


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


def csv_safe_cell(val: Any) -> str:
    text = str(val if val is not None else "")
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + text
    return text


def execute_single_automation(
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


def execute_automations_for_trigger(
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
        execute_single_automation(conn, row, context, is_test=False)


def row_to_automation(conn: Any, row: Any) -> Dict[str, Any]:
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


def row_to_page(conn: Any, row: Any) -> Dict[str, Any]:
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
