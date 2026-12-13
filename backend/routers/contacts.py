import csv
import io
import re
import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from database import get_connection
from schemas import ContactCreate, ContactUpdate
from services.helpers import execute_automations_for_trigger

router = APIRouter(tags=["contacts"])


@router.get("/api/contacts")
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


@router.post("/api/contacts", status_code=201)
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
        execute_automations_for_trigger(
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


@router.put("/api/contacts/{contact_id}")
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


@router.get("/api/contacts/export.csv")
def export_contacts_csv():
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


@router.delete("/api/contacts/{contact_id}")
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
