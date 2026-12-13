# Automated & Manual Test Report

## Executed Commands & Observed Outputs

| Suite / Check | Scope | Result | Notes |
|---|---|---|---|
| `python -m py_compile main.py database.py libsql_adapter.py storage.py ai_engine.py` | Backend syntax | `PASS` (exit 0) | All 5 Python modules compile cleanly |
| `python -m unittest test_adapters.py -v` | Turso Hrana adapter, prod guards, Cloudinary signing | `PASS` (`4/4` OK in 0.574s) | Mock Hrana v2 server + env guards |
| `FORMFIELD_TEST_API=http://127.0.0.1:8022 python test_api.py` | Form CRUD, publish, branching, validation, responses | `PASS` (`4/4` OK in 0.064s) | Runs against live FastAPI + SQLite |
| Copilot Expand Regression (`POST /api/ai/copilot`) | Expand 1-question form to 8 questions | `PASS` (`COPILOT_EXPAND_8_OK`) | Verified on port `8023` |
| SQLite Integrity (`PRAGMA integrity_check`, `foreign_key_check`) | `backend/typeform_clone.db` | `PASS` (`ok`, `0` FK errors) | All 10 tables & 5 custom indexes verified |
| `npm run lint` (`frontend/`) | ESLint | `PASS` (`0` errors, `0` warnings) | Verified after final edit |
| `npx tsc --noEmit` (`frontend/`) | TypeScript type check | `PASS` (`0` errors) | Verified after final edit |
| `npm run build` (`frontend/`) | Next.js 16.5.1 production build | `PASS` (`15/15` routes) | Includes `/`, `/f/[slug]`, `/p/[slug]`, `/builder/[id]`, `/results/[id]`, `/workspace/*` |
| Live Vercel Probe (`https://formfield-swart.vercel.app/`) | Production HTTP headers | `PASS` (`HTTP/2 200`) | Frontend reachable |
| Live Render Probe (`https://formfield-1-v290.onrender.com/api/health`) | Production backend health | `PARTIAL` (`HTTP 200`, `database: sqlite, storage: local`) | Turso & Cloudinary env vars not yet set on Render |
| Headless Playwright Browser E2E | Automated browser run | `UNVERIFIED` (`NO_PLAYWRIGHT`) | Playwright binary/package not installed in this environment |
