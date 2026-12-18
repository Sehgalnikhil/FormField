import csv
import io
import json
import re
import sqlite3
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from database import get_connection, sync_form_questions
from libsql_adapter import LibSQLIntegrityError
from schemas import FormCreate, FormTheme, FormUpdate, QuestionItem
from services.helpers import row_to_form, slugify

router = APIRouter(tags=["forms"])


@router.get("/api/forms")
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


@router.post("/api/forms", status_code=201)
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


@router.get("/api/forms/{form_id}")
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


@router.put("/api/forms/{form_id}")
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


@router.post("/api/forms/{form_id}/publish")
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


@router.get("/api/forms/{form_id}/versions")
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


@router.post("/api/forms/{form_id}/versions", status_code=201)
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


@router.post("/api/forms/{form_id}/versions/{version_id}/restore")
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


@router.post("/api/forms/{form_id}/duplicate", status_code=201)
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


@router.delete("/api/forms/{form_id}")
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


@router.get("/api/forms/{form_id}/responses")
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

        event_rows = conn.execute(
            "SELECT session_id, event_type, question_id, duration_ms FROM form_events WHERE form_id = ?",
            (form_id,),
        ).fetchall()

        duration_by_session: Dict[str, float] = {}
        steps_by_session: Dict[str, set] = {}
        for e in event_rows:
            sid = e["session_id"] or ""
            if sid and e["event_type"] == "complete" and (e["duration_ms"] or 0) > 0:
                duration_by_session[sid] = round(e["duration_ms"] / 1000, 1)
            if sid and e["event_type"] == "step" and e["question_id"]:
                steps_by_session.setdefault(sid, set()).add(e["question_id"])

        form_questions = json.loads(form_row["questions"]) if form_row["questions"] else []
        flat_q_ids = [
            child.get("id")
            for q in form_questions
            for child in (q.get("children") or [q])
            if child.get("id")
        ]
        total_q_count = len(flat_q_ids)

        responses = []
        for r in rows:
            ans_dict = json.loads(r["answers"])
            sid = r["session_id"] or ""
            ans_count = sum(
                1 for qid in flat_q_ids if str(ans_dict.get(qid, "") or "").strip()
            )
            comp_pct = (
                round((ans_count / total_q_count) * 100) if total_q_count > 0 else 0
            )
            responses.append(
                {
                    "id": r["id"],
                    "formId": r["form_id"],
                    "sessionId": sid,
                    "answers": ans_dict,
                    "submittedAt": r["submitted_at"],
                    "isPartial": bool(r["is_partial"]),
                    "durationSec": duration_by_session.get(sid),
                    "stepsViewed": len(steps_by_session.get(sid, set())),
                    "answeredCount": ans_count,
                    "totalQuestions": total_q_count,
                    "completionPercent": comp_pct,
                }
            )
        completed_responses = [r for r in responses if not r["isPartial"]]

        view_sessions = {e["session_id"] for e in event_rows if e["event_type"] == "view"}
        start_sessions = {
            e["session_id"] for e in event_rows if e["event_type"] in ("step", "partial", "complete")
        }
        complete_events = [e for e in event_rows if e["event_type"] == "complete"]
        partial_count = sum(1 for r in responses if r["isPartial"]) or sum(
            1 for e in event_rows if e["event_type"] == "partial"
        )
        durations = [e["duration_ms"] for e in complete_events if e["duration_ms"] > 0]
        avg_duration_sec = round(sum(durations) / len(durations) / 1000, 1) if durations else 0.0
        fastest_duration_sec = round(min(durations) / 1000, 1) if durations else 0.0
        slowest_duration_sec = round(max(durations) / 1000, 1) if durations else 0.0
        total_views = max(len(view_sessions), len(completed_responses))
        total_starts = max(len(start_sessions), len(responses))
        completion_rate = (
            round((len(completed_responses) / total_views) * 100)
            if total_views > 0
            else 0
        )
        step_views: Dict[str, set] = {}
        for e in event_rows:
            if e["event_type"] == "step" and e["question_id"]:
                step_views.setdefault(e["question_id"], set()).add(e["session_id"])

        now_dt = datetime.now(timezone.utc)
        day_buckets: Dict[str, Dict[str, int]] = {}
        for d_off in range(6, -1, -1):
            d_key = (now_dt - timedelta(days=d_off)).strftime("%Y-%m-%d")
            day_buckets[d_key] = {"completed": 0, "partial": 0}
        recent_24h = 0
        for r in responses:
            raw_ts = (r["submittedAt"] or "").replace("Z", "+00:00")
            try:
                dt = datetime.fromisoformat(raw_ts)
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
                if (now_dt - dt).total_seconds() <= 86400:
                    recent_24h += 1
                d_key = dt.strftime("%Y-%m-%d")
                if d_key in day_buckets:
                    if r["isPartial"]:
                        day_buckets[d_key]["partial"] += 1
                    else:
                        day_buckets[d_key]["completed"] += 1
            except ValueError:
                pass

        return {
            "form": row_to_form(form_row, len(completed_responses)),
            "responses": responses,
            "analytics": {
                "totalViews": total_views,
                "totalStarts": total_starts,
                "completedCount": len(completed_responses),
                "completionRate": completion_rate,
                "avgDurationSec": avg_duration_sec,
                "fastestDurationSec": fastest_duration_sec,
                "slowestDurationSec": slowest_duration_sec,
                "partialCount": partial_count,
                "recent24hCount": recent_24h,
                "viewsByQuestion": {k: len(v) for k, v in step_views.items()},
                "responsesPerDay": [
                    {"date": k, "completed": v["completed"], "partial": v["partial"]}
                    for k, v in day_buckets.items()
                ],
            },
        }
    finally:
        conn.close()


@router.get("/api/analytics/workspace")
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


@router.get("/api/forms/{form_id}/responses.csv")
def export_responses_csv(form_id: str):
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
