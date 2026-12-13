"""Persistent file storage adapter: Cloudinary (free tier) in production, local disk in dev.

Respondent uploads are stored as `type=authenticated` on Cloudinary and served
through `/api/uploads/{form_id}/{filename}` using signed private download URLs
so raw object-storage URLs are never exposed publicly.
"""

from __future__ import annotations

import hashlib
import os
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
import json
from pathlib import Path
from typing import Any, Dict, Optional, Tuple


BLOCKED_RESPONSE_EXTENSIONS = {
    ".exe", ".bat", ".cmd", ".sh", ".msi", ".dll", ".com", ".scr",
    ".ps1", ".vbs", ".js", ".mjs", ".cjs", ".html", ".htm", ".php", ".py",
}

ALLOWED_MEDIA_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".avif"}


def get_uploads_dir() -> Path:
    base = (
        Path(os.environ["FORMFIELD_UPLOADS_DIR"])
        if os.environ.get("FORMFIELD_UPLOADS_DIR")
        else (Path("/tmp/uploads") if os.environ.get("VERCEL") else Path(__file__).parent / "uploads")
    )
    base.mkdir(parents=True, exist_ok=True)
    return base


def _cloudinary_config() -> Optional[Tuple[str, str, str]]:
    cloud = os.environ.get("CLOUDINARY_CLOUD_NAME", "").strip()
    key = os.environ.get("CLOUDINARY_API_KEY", "").strip()
    secret = os.environ.get("CLOUDINARY_API_SECRET", "").strip()
    if cloud and key and secret:
        return cloud, key, secret
    return None


def get_storage_mode() -> str:
    return "cloudinary" if _cloudinary_config() is not None else "local"


def require_persistent_storage_if_configured() -> None:
    require_persistent = os.environ.get("FORMFIELD_REQUIRE_PERSISTENT_STORAGE", "").strip().lower() in ("1", "true", "yes")
    if require_persistent and _cloudinary_config() is None and not os.environ.get("FORMFIELD_UPLOADS_DIR", "").strip():
        raise RuntimeError(
            "Persistent file storage required in production: configure CLOUDINARY_CLOUD_NAME, "
            "CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET (or FORMFIELD_UPLOADS_DIR on a mounted disk)."
        )


def _sign_cloudinary(params: Dict[str, Any], api_secret: str) -> str:
    sorted_items = sorted((k, v) for k, v in params.items() if v is not None and v != "")
    to_sign = "&".join(f"{k}={v}" for k, v in sorted_items) + api_secret
    return hashlib.sha1(to_sign.encode("utf-8")).hexdigest()


def _upload_to_cloudinary(
    content: bytes,
    filename: str,
    content_type: str,
    folder: str,
    public_id: str,
    resource_type: str,
    delivery_type: str,
) -> Dict[str, Any]:
    cfg = _cloudinary_config()
    if cfg is None:
        raise RuntimeError("Cloudinary credentials are not configured")
    cloud_name, api_key, api_secret = cfg
    timestamp = int(time.time())

    sign_params = {
        "folder": folder,
        "public_id": public_id,
        "timestamp": timestamp,
        "type": delivery_type,
    }
    signature = _sign_cloudinary(sign_params, api_secret)

    fields = {
        "api_key": api_key,
        "folder": folder,
        "public_id": public_id,
        "signature": signature,
        "timestamp": str(timestamp),
        "type": delivery_type,
    }

    boundary = f"----FormfieldCloudinary{uuid.uuid4().hex}"
    parts = []
    for k, v in fields.items():
        parts.append(
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode("utf-8")
        )
    parts.append(
        (
            f"--{boundary}\r\n"
            f"Content-Disposition: form-data; name=\"file\"; filename=\"{filename}\"\r\n"
            f"Content-Type: {content_type or 'application/octet-stream'}\r\n\r\n"
        ).encode("utf-8")
        + content
        + b"\r\n"
    )
    parts.append(f"--{boundary}--\r\n".encode("utf-8"))
    body = b"".join(parts)

    url = f"https://api.cloudinary.com/v1_1/{cloud_name}/{resource_type}/upload"
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="ignore")
        raise RuntimeError(f"Cloudinary upload failed ({exc.code}): {detail}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Cloudinary upload error: {exc.reason}") from exc


def fetch_cloudinary_authenticated_bytes(
    public_id: str,
    resource_type: str = "raw",
    delivery_type: str = "authenticated",
) -> bytes:
    cfg = _cloudinary_config()
    if cfg is None:
        raise RuntimeError("Cloudinary credentials are not configured")
    cloud_name, api_key, api_secret = cfg
    timestamp = int(time.time())
    sign_params = {
        "public_id": public_id,
        "timestamp": timestamp,
        "type": delivery_type,
    }
    signature = _sign_cloudinary(sign_params, api_secret)
    query = urllib.parse.urlencode(
        {
            "api_key": api_key,
            "public_id": public_id,
            "signature": signature,
            "timestamp": timestamp,
            "type": delivery_type,
        }
    )
    download_url = f"https://api.cloudinary.com/v1_1/{cloud_name}/{resource_type}/download?{query}"
    req = urllib.request.Request(download_url, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.read()
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="ignore")
        raise RuntimeError(f"Cloudinary download failed ({exc.code}): {detail}") from exc


def fetch_remote_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, method="GET")
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read()


def save_response_upload(
    form_id: str,
    stored_name: str,
    original_name: str,
    content: bytes,
    content_type: str,
) -> Dict[str, Any]:
    require_persistent_storage_if_configured()
    if _cloudinary_config() is not None:
        res = _upload_to_cloudinary(
            content=content,
            filename=original_name,
            content_type=content_type,
            folder=f"formfield/uploads/{form_id}",
            public_id=stored_name,
            resource_type="raw",
            delivery_type="authenticated",
        )
        return {
            "storage_provider": "cloudinary",
            "remote_public_id": res.get("public_id", f"formfield/uploads/{form_id}/{stored_name}"),
            "remote_resource_type": res.get("resource_type", "raw"),
            "remote_url": "",  # Never expose raw authenticated URL directly
        }

    target_dir = get_uploads_dir() / form_id
    target_dir.mkdir(parents=True, exist_ok=True)
    (target_dir / stored_name).write_bytes(content)
    return {
        "storage_provider": "local",
        "remote_public_id": "",
        "remote_resource_type": "raw",
        "remote_url": "",
    }


def save_media_upload(
    stored_name: str,
    original_name: str,
    content: bytes,
    content_type: str,
) -> Dict[str, Any]:
    require_persistent_storage_if_configured()
    if _cloudinary_config() is not None:
        res = _upload_to_cloudinary(
            content=content,
            filename=original_name,
            content_type=content_type,
            folder="formfield/media",
            public_id=stored_name,
            resource_type="image",
            delivery_type="upload",
        )
        return {
            "storage_provider": "cloudinary",
            "remote_public_id": res.get("public_id", f"formfield/media/{stored_name}"),
            "remote_resource_type": res.get("resource_type", "image"),
            "remote_url": res.get("secure_url", ""),
        }

    media_dir = get_uploads_dir() / "media"
    media_dir.mkdir(parents=True, exist_ok=True)
    (media_dir / stored_name).write_bytes(content)
    return {
        "storage_provider": "local",
        "remote_public_id": "",
        "remote_resource_type": "image",
        "remote_url": "",
    }
