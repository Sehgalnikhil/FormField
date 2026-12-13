import json
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from database import get_connection
from schemas import AutomationCreate, AutomationUpdate
from services.helpers import execute_single_automation, row_to_automation

router = APIRouter(tags=["automations"])


@router.get("/api/automations")
def list_automations():
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM automations ORDER BY created_at DESC").fetchall()
        return [row_to_automation(conn, r) for r in rows]
    finally:
        conn.close()


@router.post("/api/automations", status_code=201)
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
        return row_to_automation(conn, row)
    finally:
        conn.close()


@router.put("/api/automations/{auto_id}")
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
        return row_to_automation(conn, row)
    finally:
        conn.close()


@router.post("/api/automations/{auto_id}/run")
def run_automation(auto_id: str):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM automations WHERE id = ?", (auto_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Automation not found")
        log = execute_single_automation(
            conn,
            row,
            {"event": "manual_test", "formId": row["form_id"]},
            is_test=True,
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM automations WHERE id = ?", (auto_id,)).fetchone()
        return {"automation": row_to_automation(conn, updated), "log": log}
    finally:
        conn.close()


@router.delete("/api/automations/{auto_id}")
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
