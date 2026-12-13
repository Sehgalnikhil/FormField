# Deployment Checklist (Zero-Cost Persistent Production)

- [x] `frontend/` passes `npm run lint` (`0` errors, `0` warnings), `npx tsc --noEmit` (`0` errors), and `npm run build` (`15/15` routes).
- [x] `backend/libsql_adapter.py` implements zero-dependency Turso/libSQL Hrana v2 HTTP adapter (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`), preserving native `sqlite3` locally.
- [x] `backend/storage.py` implements free-tier Cloudinary signed uploads (`type=authenticated` for private respondent uploads), preserving local disk storage in dev.
- [x] `render.yaml` configured for `plan: free` with `FORMFIELD_REQUIRE_PERSISTENT_DB=true` and `FORMFIELD_REQUIRE_PERSISTENT_STORAGE=true`.
- [x] Vercel `formfield` (`https://formfield-swart.vercel.app`) `NEXT_PUBLIC_API_URL` points to `https://formfield-1-v290.onrender.com`.
- [ ] **P0 Hosted Persistence Verification (PENDING CREDENTIALS):** `GET https://formfield-1-v290.onrender.com/api/health` currently returns `{"status":"ok","database":"sqlite","storage":"local"}`. Add `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `FORMFIELD_REQUIRE_PERSISTENT_DB=true`, and `FORMFIELD_REQUIRE_PERSISTENT_STORAGE=true` in Render Dashboard, deploy latest commit, verify `/api/health` returns `{"status":"ok","database":"turso","storage":"cloudinary"}`, and run the restart acceptance test.
