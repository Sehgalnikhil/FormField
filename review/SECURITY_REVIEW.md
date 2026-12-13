# Security & Privacy Review

- **SQL Injection:** All SQLite & Turso queries use parameterized `?` bindings (`LibSQLConnection` encodes typed Hrana args); zero string interpolation of user inputs into SQL.
- **XSS & HTML Safety:** React auto-escapes rendered values; no `dangerouslySetInnerHTML` on user/respondent content.
- **CSV Formula Injection:** Both `responses.csv` and `contacts/export.csv` neutralize leading `=`, `+`, `-`, `@`, `\t`, `\r` (even after leading whitespace via `s.lstrip()`) by prefixing `'`.
- **File Uploads:** Respondent uploads enforce a 10 MB limit, reject dangerous executable extensions (`BLOCKED_RESPONSE_EXTENSIONS`), sanitize filenames, and store on Cloudinary as `type="authenticated"` served only via `/api/uploads/{form_id}/{filename}` with `X-Content-Type-Options: nosniff`.
- **CORS:** Restricted to `localhost:3000`, `127.0.0.1:3000`, and `https://*.vercel.app` regex.
- **Known Limitation (Permitted by Assignment):** Creator endpoints (`/api/forms`, `/api/contacts`, `/api/workspace/invites`) assume a single logged-in creator without JWT/session enforcement; multi-tenant production deployment would require server-side auth middleware and per-owner authorization checks.
