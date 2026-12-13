import base64
import json
import os
import sqlite3
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

import database
import storage
from libsql_adapter import LibSQLConnection, LibSQLError, LibSQLIntegrityError


def _encode_sqlite_cell(val):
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


def _decode_hrana_arg(arg):
    t = arg.get("type")
    if t == "null":
        return None
    if t == "integer":
        return int(arg["value"])
    if t == "float":
        return float(arg["value"])
    if t == "blob":
        return base64.b64decode(arg.get("base64", ""))
    return arg.get("value")


class _MockHranaState:
    def __init__(self, db_file: Path) -> None:
        self.conn = sqlite3.connect(db_file, check_same_thread=False, isolation_level=None)
        self.lock = threading.Lock()


def _make_hrana_handler(state: _MockHranaState, expected_token: str):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            return

        def do_POST(self):
            if self.path != "/v2/pipeline":
                self.send_response(404)
                self.end_headers()
                return
            auth = self.headers.get("Authorization", "")
            if expected_token and auth != f"Bearer {expected_token}":
                self.send_response(401)
                self.end_headers()
                self.wfile.write(b'{"error":"unauthorized"}')
                return

            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8"))
            results = []
            with state.lock:
                for req in body.get("requests", []):
                    rtype = req.get("type")
                    if rtype == "close":
                        results.append({"type": "ok", "response": {"type": "close"}})
                        continue
                    stmt = req["stmt"]
                    sql = stmt["sql"]
                    args = [_decode_hrana_arg(a) for a in stmt.get("args", [])]
                    try:
                        cur = state.conn.execute(sql, args)
                        cols = [{"name": d[0]} for d in (cur.description or [])]
                        rows = [
                            [_encode_sqlite_cell(v) for v in row]
                            for row in (cur.fetchall() if cur.description else [])
                        ]
                        if sql.strip().upper().startswith(("INSERT", "UPDATE", "DELETE", "CREATE", "ALTER", "DROP")):
                            if not state.conn.in_transaction:
                                state.conn.commit()
                        results.append(
                            {
                                "type": "ok",
                                "response": {
                                    "type": "execute",
                                    "result": {
                                        "cols": cols,
                                        "rows": rows,
                                        "affected_row_count": cur.rowcount,
                                        "last_insert_rowid": cur.lastrowid,
                                    },
                                },
                            }
                        )
                    except sqlite3.Error as exc:
                        results.append(
                            {
                                "type": "error",
                                "error": {"message": str(exc)},
                            }
                        )

            payload = json.dumps({"baton": "mock-baton-1", "results": results}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

    return Handler


class TestTursoAndStorageAdapters(unittest.TestCase):
    def test_remote_database_requires_encrypted_transport(self):
        for scheme in ("http", "ws"):
            with self.subTest(scheme=scheme), self.assertRaises(ValueError):
                LibSQLConnection(f"{scheme}://database.example.test")
        self.assertEqual(LibSQLConnection("libsql://db.example.test").base_url,
                         "https://db.example.test")
        self.assertEqual(LibSQLConnection("http://localhost:8080").base_url,
                         "http://localhost:8080")

    def test_libsql_adapter_schema_seed_fk_and_queries(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            db_file = Path(tmpdir) / "mock_turso.db"
            state = _MockHranaState(db_file)
            server = ThreadingHTTPServer(("127.0.0.1", 0), _make_hrana_handler(state, "test-token"))
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            port = server.server_address[1]
            try:
                with patch.dict(
                    os.environ,
                    {
                        "TURSO_DATABASE_URL": f"http://127.0.0.1:{port}",
                        "TURSO_AUTH_TOKEN": "test-token",
                    },
                    clear=False,
                ):
                    database._INITIALIZED = False
                    self.assertEqual(database.get_db_mode(), "turso")
                    database.init_db()
                    conn = database.get_connection()
                    try:
                        rows = conn.execute("SELECT id, title, questions FROM forms ORDER BY id").fetchall()
                        self.assertGreaterEqual(len(rows), 3)
                        # Both key and index access work like sqlite3.Row
                        first = rows[0]
                        self.assertEqual(first["id"], first[0])
                        self.assertIsInstance(json.loads(first["questions"]), list)

                        # Idempotent re-init does not duplicate seeded forms
                        count_before = conn.execute("SELECT COUNT(*) FROM forms").fetchone()[0]
                        database._init_schema(conn)
                        count_after = conn.execute("SELECT COUNT(*) FROM forms").fetchone()[0]
                        self.assertEqual(count_before, count_after)

                        # Foreign key constraint enforced
                        with self.assertRaises(LibSQLIntegrityError):
                            conn.execute(
                                "INSERT INTO responses (id, form_id, answers, submitted_at) VALUES (?, ?, ?, ?)",
                                ("bad-resp", "nonexistent-form", "{}", "2026-12-13T00:00:00Z"),
                            )
                    finally:
                        conn.close()
            finally:
                server.shutdown()
                server.server_close()
                state.conn.close()
                database._INITIALIZED = False

    def test_production_guard_never_silently_falls_back_to_sqlite(self):
        with patch.dict(
            os.environ,
            {
                "FORMFIELD_REQUIRE_PERSISTENT_DB": "true",
                "TURSO_DATABASE_URL": "",
                "TURSO_AUTH_TOKEN": "",
                "FORMFIELD_DB_PATH": "",
            },
            clear=False,
        ):
            with self.assertRaises(RuntimeError):
                database.get_connection()

        with patch.dict(
            os.environ,
            {
                "TURSO_DATABASE_URL": "libsql://missing-token-org.turso.io",
                "TURSO_AUTH_TOKEN": "",
            },
            clear=False,
        ):
            with self.assertRaises(RuntimeError):
                database.get_connection()

        with patch.dict(
            os.environ,
            {
                "TURSO_DATABASE_URL": "http://127.0.0.1:1",
                "TURSO_AUTH_TOKEN": "token",
            },
            clear=False,
        ):
            conn = LibSQLConnection("http://127.0.0.1:1", "token", timeout=1.0)
            with self.assertRaises(LibSQLError):
                conn.execute("SELECT 1")

    def test_cloudinary_signature_and_storage_guard(self):
        with patch.dict(
            os.environ,
            {
                "FORMFIELD_REQUIRE_PERSISTENT_STORAGE": "true",
                "CLOUDINARY_CLOUD_NAME": "",
                "CLOUDINARY_API_KEY": "",
                "CLOUDINARY_API_SECRET": "",
                "FORMFIELD_UPLOADS_DIR": "",
            },
            clear=False,
        ):
            self.assertEqual(storage.get_storage_mode(), "local")
            with self.assertRaises(RuntimeError):
                storage.require_persistent_storage_if_configured()

        sig = storage._sign_cloudinary({"folder": "formfield/uploads/f1", "timestamp": 1700000000}, "secret123")
        self.assertEqual(len(sig), 40)


if __name__ == "__main__":
    unittest.main()
