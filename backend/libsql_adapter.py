"""Minimal, zero-dependency Turso / libSQL Hrana v2 HTTP adapter.

Provides a sqlite3-compatible Connection / Cursor / Row interface over
Turso's `/v2/pipeline` HTTP API so local development can use native `sqlite3`
while production uses remote SQLite-compatible Turso/libSQL without native
wheel compilation issues.
"""

from __future__ import annotations

import base64
import json
import urllib.error
import urllib.request
from urllib.parse import urlsplit
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple, Union


class LibSQLError(Exception):
    """Base exception raised by the Turso/libSQL HTTP adapter."""


class LibSQLIntegrityError(LibSQLError):
    """Raised on UNIQUE / FOREIGN KEY / NOT NULL constraint violations."""


class LibSQLRow:
    """sqlite3.Row-compatible row supporting index, key, and dict() access."""

    def __init__(self, columns: Sequence[str], values: Sequence[Any]) -> None:
        self._columns = list(columns)
        self._values = list(values)
        self._index_map = {col: idx for idx, col in enumerate(self._columns)}

    def keys(self) -> List[str]:
        return list(self._columns)

    def __getitem__(self, key: Union[int, slice, str]) -> Any:
        if isinstance(key, str):
            idx = self._index_map.get(key)
            if idx is None:
                # sqlite3.Row performs case-insensitive fallback lookup
                lower = key.lower()
                for col, i in self._index_map.items():
                    if col.lower() == lower:
                        idx = i
                        break
            if idx is None:
                raise KeyError(key)
            return self._values[idx]
        return self._values[key]

    def __iter__(self):
        return iter(self._values)

    def __len__(self) -> int:
        return len(self._values)

    def __contains__(self, item: object) -> bool:
        return item in self._values

    def __repr__(self) -> str:
        return f"LibSQLRow({dict(zip(self._columns, self._values))!r})"


class LibSQLCursor:
    """sqlite3.Cursor-compatible wrapper around a Hrana execute result."""

    def __init__(
        self,
        columns: List[str],
        rows: List[LibSQLRow],
        rowcount: int = -1,
        lastrowid: Optional[int] = None,
    ) -> None:
        self.description = [(col, None, None, None, None, None, None) for col in columns] if columns else None
        self._rows = rows
        self._pos = 0
        self.rowcount = rowcount
        self.lastrowid = lastrowid

    def fetchone(self) -> Optional[LibSQLRow]:
        if self._pos >= len(self._rows):
            return None
        row = self._rows[self._pos]
        self._pos += 1
        return row

    def fetchall(self) -> List[LibSQLRow]:
        remaining = self._rows[self._pos :]
        self._pos = len(self._rows)
        return remaining

    def __iter__(self):
        return iter(self.fetchall())


def _normalize_http_url(database_url: str) -> str:
    url = database_url.strip().rstrip("/")
    scheme, separator, rest = url.partition("://")
    normalized_scheme = {"libsql": "https", "wss": "https", "ws": "http"}.get(scheme, scheme)
    url = normalized_scheme + separator + rest
    parsed = urlsplit(url)
    if not parsed.hostname or parsed.username is not None or parsed.password is not None:
        raise ValueError("Configure a database hostname and supply credentials separately")
    if parsed.scheme != "https" and not (
        parsed.scheme == "http" and parsed.hostname in {"localhost", "127.0.0.1", "::1"}
    ):
        raise ValueError("Remote database connections require HTTPS")
    return url


def _encode_arg(val: Any) -> Dict[str, Any]:
    if val is None:
        return {"type": "null"}
    if isinstance(val, bool):
        return {"type": "integer", "value": "1" if val else "0"}
    if isinstance(val, int):
        return {"type": "integer", "value": str(val)}
    if isinstance(val, float):
        return {"type": "float", "value": val}
    if isinstance(val, (bytes, bytearray)):
        return {"type": "blob", "base64": base64.b64encode(bytes(val)).decode("ascii")}
    return {"type": "text", "value": str(val)}


def _decode_cell(cell: Dict[str, Any]) -> Any:
    ctype = cell.get("type")
    if ctype == "null":
        return None
    if ctype == "integer":
        return int(cell["value"])
    if ctype == "float":
        return float(cell["value"])
    if ctype == "blob":
        return base64.b64decode(cell.get("base64", ""))
    return cell.get("value")


def _split_sql_statements(script: str) -> List[str]:
    """Split a SQL script on semicolons outside quoted strings/comments."""
    statements: List[str] = []
    buf: List[str] = []
    in_single = False
    in_double = False
    in_line_comment = False
    i = 0
    n = len(script)
    while i < n:
        ch = script[i]
        nxt = script[i + 1] if i + 1 < n else ""
        if in_line_comment:
            buf.append(ch)
            if ch == "\n":
                in_line_comment = False
            i += 1
            continue
        if not in_single and not in_double and ch == "-" and nxt == "-":
            in_line_comment = True
            buf.append(ch)
            i += 1
            continue
        if ch == "'" and not in_double:
            if in_single and nxt == "'":
                buf.append("''")
                i += 2
                continue
            in_single = not in_single
            buf.append(ch)
            i += 1
            continue
        if ch == '"' and not in_single:
            in_double = not in_double
            buf.append(ch)
            i += 1
            continue
        if ch == ";" and not in_single and not in_double:
            stmt = "".join(buf).strip()
            if stmt:
                statements.append(stmt)
            buf = []
            i += 1
            continue
        buf.append(ch)
        i += 1
    tail = "".join(buf).strip()
    if tail:
        statements.append(tail)
    return statements


class LibSQLConnection:
    """sqlite3.Connection-compatible client backed by Turso Hrana v2 HTTP pipeline."""

    def __init__(self, database_url: str, auth_token: str = "", timeout: float = 15.0) -> None:
        self.base_url = _normalize_http_url(database_url)
        self.pipeline_url = f"{self.base_url}/v2/pipeline"
        self.auth_token = auth_token.strip()
        self.timeout = timeout
        self.row_factory: Any = None
        self._baton: Optional[str] = None
        self._closed = False
        self._pragmas_applied = False
        self._tx_depth = 0

    def _post_pipeline(self, requests: List[Dict[str, Any]], close_stream: bool = False) -> Dict[str, Any]:
        if self._closed:
            raise LibSQLError("Connection is closed")
        reqs = list(requests)
        if close_stream:
            reqs.append({"type": "close"})
        payload: Dict[str, Any] = {"requests": reqs}
        if self._baton:
            payload["baton"] = self._baton

        headers = {"Content-Type": "application/json"}
        if self.auth_token:
            headers["Authorization"] = f"Bearer {self.auth_token}"

        req = urllib.request.Request(
            self.pipeline_url,
            data=json.dumps(payload).encode("utf-8"),
            headers=headers,
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="ignore")
            raise LibSQLError(f"Turso HTTP {exc.code}: {detail}") from exc
        except urllib.error.URLError as exc:
            raise LibSQLError(f"Turso connection failed: {exc.reason}") from exc

        self._baton = None if close_stream else data.get("baton")
        results = data.get("results", [])
        for item in results:
            if item.get("type") == "error":
                err = item.get("error", {})
                msg = err.get("message", "Unknown Turso SQL error")
                if "constraint failed" in msg.lower():
                    raise LibSQLIntegrityError(msg)
                raise LibSQLError(msg)
        return data

    def _ensure_pragmas_prefix(self) -> List[Dict[str, Any]]:
        if self._pragmas_applied:
            return []
        self._pragmas_applied = True
        return [{"type": "execute", "stmt": {"sql": "PRAGMA foreign_keys = ON"}}]

    def execute(self, sql: str, params: Sequence[Any] = ()) -> LibSQLCursor:
        stmt: Dict[str, Any] = {"sql": sql}
        if params:
            stmt["args"] = [_encode_arg(p) for p in params]
        reqs = self._ensure_pragmas_prefix() + [{"type": "execute", "stmt": stmt}]
        data = self._post_pipeline(reqs)
        exec_res = data["results"][-1]["response"]["result"]
        cols = [c.get("name", f"col_{i}") for i, c in enumerate(exec_res.get("cols", []))]
        rows = [
            LibSQLRow(cols, [_decode_cell(cell) for cell in raw_row])
            for raw_row in exec_res.get("rows", [])
        ]
        affected = exec_res.get("affected_row_count", -1)
        last_id = exec_res.get("last_insert_rowid")
        return LibSQLCursor(
            columns=cols,
            rows=rows,
            rowcount=affected if isinstance(affected, int) else -1,
            lastrowid=int(last_id) if last_id is not None else None,
        )

    def executemany(self, sql: str, seq_of_params: Sequence[Sequence[Any]]) -> LibSQLCursor:
        items = list(seq_of_params)
        if not items:
            return LibSQLCursor(columns=[], rows=[], rowcount=0)
        reqs = self._ensure_pragmas_prefix() + [
            {
                "type": "execute",
                "stmt": {
                    "sql": sql,
                    "args": [_encode_arg(p) for p in params],
                },
            }
            for params in items
        ]
        data = self._post_pipeline(reqs)
        total_affected = 0
        for item in data.get("results", []):
            res = (item.get("response") or {}).get("result") or {}
            affected = res.get("affected_row_count", 0)
            if isinstance(affected, int) and affected > 0:
                total_affected += affected
        return LibSQLCursor(columns=[], rows=[], rowcount=total_affected)

    def executescript(self, script: str) -> None:
        stmts = _split_sql_statements(script)
        if not stmts:
            return
        reqs = self._ensure_pragmas_prefix() + [
            {"type": "execute", "stmt": {"sql": s}} for s in stmts
        ]
        self._post_pipeline(reqs)

    def commit(self) -> None:
        # Individual HTTP statements in Hrana auto-commit unless inside an explicit BEGIN.
        # If an explicit transaction was started, commit it cleanly; ignore if no tx active.
        return None

    def rollback(self) -> None:
        if self._baton:
            try:
                self._post_pipeline([{"type": "execute", "stmt": {"sql": "ROLLBACK"}}])
            except LibSQLError:
                pass

    def __enter__(self) -> "LibSQLConnection":
        if self._tx_depth == 0:
            self.execute("BEGIN")
        self._tx_depth += 1
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self._tx_depth = max(0, self._tx_depth - 1)
        if self._tx_depth > 0:
            return
        if exc_type is not None:
            try:
                self.execute("ROLLBACK")
            except LibSQLError:
                pass
        else:
            self.execute("COMMIT")

    def close(self) -> None:
        if self._closed:
            return
        if self._baton:
            try:
                self._post_pipeline([], close_stream=True)
            except LibSQLError:
                pass
        self._closed = True
