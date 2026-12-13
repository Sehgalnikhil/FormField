import json
import sqlite3
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from database import get_connection
from libsql_adapter import LibSQLIntegrityError
from schemas import PageCreate, PageUpdate
from services.helpers import row_to_form, row_to_page, slugify

router = APIRouter(tags=["pages"])


@router.get("/api/pages")
def list_pages():
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM pages ORDER BY updated_at DESC").fetchall()
        return [row_to_page(conn, r) for r in rows]
    finally:
        conn.close()


@router.post("/api/pages", status_code=201)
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
        return row_to_page(conn, row)
    finally:
        conn.close()


@router.put("/api/pages/{page_id}")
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
        return row_to_page(conn, row)
    finally:
        conn.close()


@router.delete("/api/pages/{page_id}")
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


@router.get("/api/public/pages/{slug}")
def get_public_page(slug: str):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM pages WHERE slug = ?", (slug,)).fetchone()
        if not row or row["status"] != "published":
            raise HTTPException(status_code=404, detail="Page not found")
        conn.execute("UPDATE pages SET views = views + 1 WHERE id = ?", (row["id"],))
        conn.commit()
        refreshed = conn.execute("SELECT * FROM pages WHERE id = ?", (row["id"],)).fetchone()
        page_obj = row_to_page(conn, refreshed)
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
