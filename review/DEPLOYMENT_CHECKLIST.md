# Deployment Checklist (Zero-Cost Persistent Production)

- [x] `frontend/` Next.js production build passes (`npm run lint && npm run build`, `0` errors, `0` warnings).
- [x] `backend/libsql_adapter.py` implements a zero-dependency Turso/libSQL Hrana v2 HTTP adapter (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`), while preserving native `sqlite3` for local development.
- [x] `backend/database.py` enforces `FORMFIELD_REQUIRE_PERSISTENT_DB=true` (never silently falls back to ephemeral local SQLite in production).
- [x] `backend/storage.py` implements free-tier Cloudinary signed uploads (`type=authenticated` for private respondent uploads, served via `/api/uploads/{form_id}/{filename}`) and preserves local disk storage for development, while enforcing `FORMFIELD_REQUIRE_PERSISTENT_STORAGE=true`.
- [x] `backend/test_adapters.py` (`3/3` OK) and `backend/test_api.py` (`4/4` OK) pass locally.
- [x] `render.yaml` updated to `plan: free` with `FORMFIELD_REQUIRE_PERSISTENT_DB=true`, `FORMFIELD_REQUIRE_PERSISTENT_STORAGE=true`, and sync-false placeholders for Turso and Cloudinary secrets.
- [x] Vercel `NEXT_PUBLIC_API_URL` updated to `https://formfield-1-v290.onrender.com` (`dpl_Ex3L5QmedjzSxWsRnhr6SAneRZ6J` READY at `https://formfield-swart.vercel.app`).
- [ ] **Hosted Turso + Cloudinary + Render Restart Acceptance Test (PENDING CREDENTIALS)**: Set `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in Render Dashboard (`formfield-1-v290`), redeploy Render, verify `/api/health` returns `{"status":"ok","database":"turso","storage":"cloudinary"}`, and run the create → publish → submit → upload → Render restart → retrieve acceptance test.
